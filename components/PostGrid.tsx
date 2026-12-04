import type { WpEntry } from "@/lib/wp";
import { formatDate } from "@/lib/content";

function PostCard({ post, featured = false }: { post: WpEntry; featured?: boolean }) {
  return (
    <article className={featured ? "card card-featured" : "card"}>
      <a className="card-image" href={`/${post.slug}/`} tabIndex={-1} aria-hidden="true">
        {post.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.image.src} alt="" loading={featured ? "eager" : "lazy"} />
        )}
      </a>
      <div className="card-body">
        <h3 className="card-title">
          <a href={`/${post.slug}/`}>{post.title}</a>
        </h3>
        <time className="card-date" dateTime={post.date}>
          {formatDate(post.date)}
        </time>
        <p className="card-excerpt">{post.excerpt}</p>
      </div>
    </article>
  );
}

export function PostGrid({ posts, featured }: { posts: WpEntry[]; featured?: WpEntry }) {
  if (posts.length === 0) return <p>Įrašų nerasta.</p>;
  const rest = featured ? posts.filter((p) => p.id !== featured.id) : posts;
  return (
    <>
      {featured && <PostCard post={featured} featured />}
      <div className="grid">
        {rest.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    </>
  );
}
