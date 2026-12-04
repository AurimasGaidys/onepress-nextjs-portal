import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSite } from "@/sites";
import { getCategoryBySlug, getPosts } from "@/lib/wp";
import { PostGrid } from "@/components/PostGrid";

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
  const category = await getCategoryBySlug(site, slug);
  if (!category) return {};
  return {
    title: `${category.name} - ${site.name}`,
    alternates: { canonical: `/category/${category.slug}/` },
  };
}

export default async function CategoryPage({ params }: Props) {
  const { site: siteId, slug } = await params;
  const site = getSite(siteId);
  if (!site) notFound();
  const category = await getCategoryBySlug(site, slug);
  if (!category) notFound();

  // TODO: pagination as /category/{slug}/page/{n}/ to match WordPress URLs.
  const { posts } = await getPosts(site, { perPage: 24, category: category.id });

  return (
    <>
      <h1 className="section-title">{category.name}</h1>
      <PostGrid posts={posts} />
    </>
  );
}
