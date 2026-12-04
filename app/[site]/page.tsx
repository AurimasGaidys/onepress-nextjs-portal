import { notFound } from "next/navigation";
import { getSite } from "@/sites";
import { getPosts } from "@/lib/wp";
import { PostGrid } from "@/components/PostGrid";

export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ site: string }> };

export default async function HomePage({ params }: Props) {
  const site = getSite((await params).site);
  if (!site) notFound();

  const { posts } = await getPosts(site, { perPage: 12 });
  const featured = site.layout.home === "featured" ? posts[0] : undefined;

  return (
    <>
      <section className="hero">
        <h1>{site.home.title}</h1>
        <p>{site.home.intro}</p>
      </section>
      <section>
        <h2 className="section-title">{site.home.newsTitle}</h2>
        <PostGrid posts={posts} featured={featured} />
      </section>
    </>
  );
}
