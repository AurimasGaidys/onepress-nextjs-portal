import type { SiteConfig } from "@/sites/types";

export const REVALIDATE = Number(process.env.REVALIDATE_SECONDS ?? 300);

export type WpImage = { src: string; alt: string; width?: number; height?: number };

export type WpTerm = { id: number; name: string; slug: string };

export type WpEntry = {
  id: number;
  type: "post" | "page";
  slug: string;
  date: string;
  modified: string;
  title: string;
  excerpt: string;
  content: string;
  image?: WpImage;
  categories: WpTerm[];
  seo?: {
    title?: string;
    description?: string;
    ogImage?: string;
    schema?: unknown;
  };
};

export const tags = {
  site: (site: SiteConfig) => `${site.id}:all`,
  list: (site: SiteConfig) => `${site.id}:lists`,
  entry: (site: SiteConfig, slug: string) => `${site.id}:entry:${slug}`,
};

async function wpFetch(site: SiteConfig, path: string, cacheTags: string[]) {
  const res = await fetch(`${site.wpUrl}/wp-json/wp/v2/${path}`, {
    headers: { Accept: "application/json" },
    next: { revalidate: REVALIDATE, tags: [tags.site(site), ...cacheTags] },
  });
  if (!res.ok) {
    // 400 is what WordPress returns for a page number past the end.
    if (res.status === 400 || res.status === 404) return { data: null, totalPages: 0 };
    throw new Error(`WordPress ${res.status} for ${path}`);
  }
  return {
    data: await res.json(),
    totalPages: Number(res.headers.get("x-wp-totalpages") ?? 1),
  };
}

function stripTags(html: string) {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&hellip;|\[&hellip;\]/g, "…")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#8211;/g, "–")
    .replace(/&#8220;|&#8222;|&#8221;|&quot;/g, '"')
    .replace(/&#8217;|&#039;/g, "'")
    .trim();
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function mapEntry(raw: any): WpEntry {
  const media = raw._embedded?.["wp:featuredmedia"]?.[0];
  const terms: any[] = (raw._embedded?.["wp:term"] ?? []).flat();
  const yoast = raw.yoast_head_json;
  return {
    id: raw.id,
    type: raw.type === "page" ? "page" : "post",
    slug: raw.slug,
    date: raw.date,
    modified: raw.modified,
    title: stripTags(raw.title?.rendered ?? ""),
    excerpt: stripTags(raw.excerpt?.rendered ?? ""),
    content: raw.content?.rendered ?? "",
    image: media?.source_url
      ? {
          src: media.media_details?.sizes?.medium_large?.source_url ?? media.source_url,
          alt: media.alt_text ?? "",
          width: media.media_details?.width,
          height: media.media_details?.height,
        }
      : undefined,
    categories: terms
      .filter((t) => t?.taxonomy === "category")
      .map((t) => ({ id: t.id, name: t.name, slug: t.slug })),
    seo: yoast
      ? {
          title: yoast.title,
          description: yoast.description ?? yoast.og_description,
          ogImage: yoast.og_image?.[0]?.url,
          schema: yoast.schema,
        }
      : undefined,
  };
}

const LIST_FIELDS =
  "_fields=id,type,slug,date,modified,title,excerpt,featured_media,_links,_embedded";

export async function getPosts(
  site: SiteConfig,
  opts: { page?: number; perPage?: number; category?: number } = {},
) {
  const { page = 1, perPage = 12, category } = opts;
  const query = [
    `per_page=${perPage}`,
    `page=${page}`,
    "_embed=wp:featuredmedia",
    LIST_FIELDS,
    category ? `categories=${category}` : "",
  ]
    .filter(Boolean)
    .join("&");
  const { data, totalPages } = await wpFetch(site, `posts?${query}`, [tags.list(site)]);
  return { posts: ((data as any[]) ?? []).map(mapEntry), totalPages };
}

/** Finds a post by slug, falling back to a WordPress page with that slug. */
export async function getEntryBySlug(site: SiteConfig, slug: string): Promise<WpEntry | null> {
  const safe = encodeURIComponent(slug);
  for (const type of ["posts", "pages"] as const) {
    const { data } = await wpFetch(site, `${type}?slug=${safe}&_embed=wp:featuredmedia,wp:term`, [
      tags.entry(site, slug),
    ]);
    if (Array.isArray(data) && data.length > 0) return mapEntry(data[0]);
  }
  return null;
}

export async function getCategoryBySlug(site: SiteConfig, slug: string): Promise<WpTerm | null> {
  const { data } = await wpFetch(
    site,
    `categories?slug=${encodeURIComponent(slug)}&_fields=id,name,slug`,
    [tags.list(site)],
  );
  return Array.isArray(data) && data.length > 0 ? (data[0] as WpTerm) : null;
}
