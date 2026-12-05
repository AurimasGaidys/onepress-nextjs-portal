import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSite } from "@/sites";
import { getPageById, getPosts } from "@/lib/wp";
import { extractBlock, prepareLandingBlock } from "@/lib/content";
import { PostGrid } from "@/components/PostGrid";
import { JsonLd } from "@/components/JsonLd";

// Pages (and the CDN copy) are refreshed at most once a minute. Rendering
// reuses cached WordPress data, so this does not add load on WordPress.
export const revalidate = 60;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ site: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = getSite((await params).site);
  if (!site) return {};
  const page = site.home.wpPageId ? await getPageById(site, site.home.wpPageId) : null;
  const title = page?.seoTitle ?? `${site.home.title} - ${site.name}`;
  const description = page?.seoDescription ?? site.descriptions?.home ?? site.home.intro;
  return {
    title,
    description,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      title,
      description,
      url: "/",
      siteName: site.name,
      locale: site.locale,
      images: page?.ogImage ? [page.ogImage] : undefined,
    },
  };
}

export default async function HomePage({ params }: Props) {
  const site = getSite((await params).site);
  if (!site) notFound();
  const { home } = site;

  const [wpPage, { items: posts }] = await Promise.all([
    home.wpPageId ? getPageById(site, home.wpPageId) : null,
    getPosts(site, {
      perPage: home.newsCount ?? 12,
      filter: home.newsCategoryId ? { categories: home.newsCategoryId } : {},
    }),
  ]);

  // Hand-written landing block maintained in WordPress (search, city picker, ...).
  const rawBlock =
    wpPage && home.wpBlockClass ? extractBlock(wpPage.content, home.wpBlockClass) : null;
  const block = rawBlock ? prepareLandingBlock(site, rawBlock) : null;
  const featured = site.layout.home === "featured" ? posts[0] : undefined;

  return (
    <>
      {block ? (
        <section className="landing-block" dangerouslySetInnerHTML={{ __html: block }} />
      ) : (
        <section className="hero">
          <h1>{home.title}</h1>
          <p>{home.intro}</p>
        </section>
      )}
      <section className="news">
        <h2 className="section-title">{home.newsTitle}</h2>
        <PostGrid posts={posts} featured={featured} />
        {home.newsMore && (
          <p className="news-more">
            <a href={home.newsMore.href}>{home.newsMore.label}</a>
          </p>
        )}
      </section>
      <JsonLd schema={wpPage?.schema} />
    </>
  );
}
