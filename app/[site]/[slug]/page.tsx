import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSite } from "@/sites";
import { getEntryBySlug } from "@/lib/wp";
import { formatDate, prepareContent } from "@/lib/content";

export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ site: string; slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { site: siteId, slug } = await params;
  const site = getSite(siteId);
  if (!site) return {};
  const entry = await getEntryBySlug(site, slug);
  if (!entry) return {};

  const title = entry.seo?.title ?? `${entry.title} - ${site.name}`;
  const description = entry.seo?.description ?? entry.excerpt;
  const image = entry.seo?.ogImage ?? entry.image?.src;
  return {
    title,
    description,
    alternates: { canonical: `/${entry.slug}/` },
    openGraph: {
      type: entry.type === "post" ? "article" : "website",
      title,
      description,
      url: `/${entry.slug}/`,
      siteName: site.name,
      locale: site.locale,
      images: image ? [image] : undefined,
      publishedTime: entry.type === "post" ? entry.date : undefined,
      modifiedTime: entry.modified,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function EntryPage({ params }: Props) {
  const { site: siteId, slug } = await params;
  const site = getSite(siteId);
  if (!site) notFound();
  const entry = await getEntryBySlug(site, slug);
  if (!entry) notFound();

  return (
    <article className="entry">
      <header className="entry-header">
        {entry.type === "post" && entry.categories.length > 0 && (
          <p className="entry-cats">
            {entry.categories.map((c) => (
              <a key={c.id} href={`/category/${c.slug}/`}>
                {c.name}
              </a>
            ))}
          </p>
        )}
        <h1>{entry.title}</h1>
        {entry.type === "post" && (
          <time className="entry-date" dateTime={entry.date}>
            {formatDate(entry.date)}
          </time>
        )}
      </header>
      {entry.type === "post" && entry.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="entry-image" src={entry.image.src} alt={entry.image.alt} />
      )}
      <div
        className="entry-content"
        dangerouslySetInnerHTML={{ __html: prepareContent(site, entry.content) }}
      />
      {entry.seo?.schema != null && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(entry.seo.schema).replace(/</g, "\\u003c"),
          }}
        />
      )}
    </article>
  );
}
