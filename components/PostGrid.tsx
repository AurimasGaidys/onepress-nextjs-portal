import type { WpEntry } from "@/lib/wp";
import { formatDate } from "@/lib/content";

type Level = "h2" | "h3";

function PostCard({
  post,
  featured = false,
  level,
}: {
  post: WpEntry;
  featured?: boolean;
  level: Level;
}) {
  const Title = level;
  return (
    <article className={featured ? "card card-featured" : "card"}>
      <a className="card-image" href={post.path} tabIndex={-1} aria-hidden="true">
        {post.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.image.src} alt="" loading={featured ? "eager" : "lazy"} />
        )}
      </a>
      <div className="card-body">
        <Title className="card-title">
          <a href={post.path}>{post.title}</a>
        </Title>
        <time className="card-date" dateTime={post.date}>
          {formatDate(post.date)}
        </time>
        <p className="card-excerpt">{post.excerpt}</p>
      </div>
    </article>
  );
}

/**
 * `titleLevel` keeps the heading outline correct: "h3" under a section
 * heading (home), "h2" directly under the page title (archives).
 */
export function PostGrid({
  posts,
  featured,
  titleLevel = "h3",
}: {
  posts: WpEntry[];
  featured?: WpEntry;
  titleLevel?: Level;
}) {
  if (posts.length === 0) return <p>Įrašų nerasta.</p>;
  const rest = featured ? posts.filter((p) => p.id !== featured.id) : posts;
  return (
    <>
      {featured && <PostCard post={featured} featured level={titleLevel} />}
      <div className="grid">
        {rest.map((post) => (
          <PostCard key={post.id} post={post} level={titleLevel} />
        ))}
      </div>
    </>
  );
}
