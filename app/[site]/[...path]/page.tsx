import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { cache } from "react";
import { getSite } from "@/sites";
import { resolvePath } from "@/lib/routes";
import { extractJsonLd, formatDate, prepareContent } from "@/lib/content";
import { PostGrid } from "@/components/PostGrid";
import { Pagination } from "@/components/Pagination";
import { JsonLd } from "@/components/JsonLd";

// Pages (and the CDN copy) are refreshed at most once a minute. Rendering
// reuses cached WordPress data, so this does not add load on WordPress.
export const revalidate = 60;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ site: string; path: string[] }> };

// Same lookup for metadata and page: resolve once per request.
const resolve = cache(async (siteId: string, key: string) => {
  const site = getSite(siteId);
  if (!site) return { site: undefined, result: null };
  return { site, result: await resolvePath(site, key.split("/")) };
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { site: siteId, path } = await params;
  const { site, result } = await resolve(siteId, path.join("/"));
  if (!site || !result || result.kind === "redirect") return {};

  if (result.kind === "archive") {
    const suffix = result.page > 1 ? ` - ${result.page} puslapis` : "";
    const title = (result.seoTitle ?? `${result.title} - ${site.name}`) + suffix;
    const canonical =
      result.page > 1 ? `${result.basePath}page/${result.page}/` : result.basePath;
    return {
      title,
      description:
        result.seoDescription ??
        result.description ??
        site.descriptions?.archive?.replace("{title}", result.title),
      alternates: { canonical },
      // Only set when needed: an explicit `undefined` would cancel the
      // site-wide noindex that test deployments get from the layout.
      ...(result.noindex ? { robots: { index: false, follow: true } } : {}),
      openGraph: { type: "website", title, url: canonical, siteName: site.name, locale: site.locale },
    };
  }

  const { entry } = result;
  const title = entry.seo?.title ?? `${entry.title} - ${site.name}`;
  const description = entry.seo?.description ?? entry.excerpt;
  const image = entry.seo?.ogImage ?? entry.image?.src;
  return {
    title,
    description,
    alternates: { canonical: entry.path },
    openGraph: {
      type: entry.type === "post" ? "article" : "website",
      title,
      description,
      url: entry.path,
      siteName: site.name,
      locale: site.locale,
      images: image ? [image] : undefined,
      publishedTime: entry.type === "post" ? entry.date : undefined,
      modifiedTime: entry.modified || undefined,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function CatchAllPage({ params }: Props) {
  const { site: siteId, path } = await params;
  const { site, result } = await resolve(siteId, path.join("/"));
  if (!site || !result) notFound();
  if (result.kind === "redirect") permanentRedirect(result.to);

  if (result.kind === "archive") {
    return (
      <>
        <h1 className="section-title">{result.title}</h1>
        {result.description && result.page === 1 && (
          <p className="archive-description">{result.description}</p>
        )}
        <PostGrid posts={result.items} titleLevel="h2" />
        <Pagination basePath={result.basePath} page={result.page} totalPages={result.totalPages} />
        {result.page === 1 && <JsonLd schema={result.schema} />}
      </>
    );
  }

  const { entry } = result;
  const showMeta = entry.type === "post";
  // Some WordPress pages carry their own <h1> inside the content; a second
  // one from the title would hurt SEO, so the title is skipped there.
  const hasOwnH1 = /<h1[\s>]/i.test(entry.content);
  // JSON-LD written into the article body would be stripped by the sanitiser;
  // render it as structured data instead.
  const body = extractJsonLd(entry.content);
  return (
    <article className="entry">
      <header className="entry-header">
        {showMeta && entry.categories.length > 0 && (
          <p className="entry-cats">
            {entry.categories.map((c) => (
              <a key={c.id} href={c.path}>
                {c.name}
              </a>
            ))}
          </p>
        )}
        {!hasOwnH1 && <h1>{entry.title}</h1>}
        {showMeta && (
          <time className="entry-date" dateTime={entry.date}>
            {formatDate(entry.date)}
          </time>
        )}
      </header>
      {entry.type !== "page" && entry.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="entry-image" src={entry.image.src} alt={entry.image.alt} />
      )}
      <div
        className="entry-content"
        dangerouslySetInnerHTML={{ __html: prepareContent(site, body.html) }}
      />
      <JsonLd schema={entry.seo?.schema} />
      {body.schemas.map((schema, i) => (
        <JsonLd key={i} schema={schema} />
      ))}
    </article>
  );
}
