import type { SiteConfig } from "@/sites/types";
import { renderDivi } from "@/lib/divi";

export const REVALIDATE = Number(process.env.REVALIDATE_SECONDS ?? 300);
export const PER_PAGE = 12;

export type WpImage = { src: string; alt: string; width?: number; height?: number };

export type WpTerm = {
  id: number;
  name: string;
  slug: string;
  /** Path on the public site, e.g. /category/travel/lithuania/ */
  path: string;
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  schema?: unknown;
};

export type WpEntryType = "post" | "page";

export type WpEntry = {
  id: number;
  type: WpEntryType;
  slug: string;
  /** Path on the public site, taken from the WordPress permalink. */
  path: string;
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

export type Paged<T> = { items: T[]; totalPages: number };

export const tags = {
  site: (site: SiteConfig) => `${site.id}:all`,
  list: (site: SiteConfig) => `${site.id}:lists`,
  entry: (site: SiteConfig, slug: string) => `${site.id}:entry:${slug}`,
};

/* eslint-disable @typescript-eslint/no-explicit-any */

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// At most this many requests reach WordPress at once (per server process), so a
// crawl burst on a cold cache cannot overload it.
const MAX_PARALLEL = Number(process.env.WP_MAX_PARALLEL ?? 3);
let active = 0;
const waiting: (() => void)[] = [];

async function withSlot<T>(task: () => Promise<T>): Promise<T> {
  if (active >= MAX_PARALLEL) await new Promise<void>((resolve) => waiting.push(resolve));
  active++;
  try {
    return await task();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

const BACKOFF_MS = [1000, 3000, 6000];

async function apiFetch(site: SiteConfig, path: string, cacheTags: string[]) {
  const url = `${site.wpUrl}/wp-json/${path}`;
  const headers = { Accept: "application/json" };
  let res: Response | null = null;
  let lastError: unknown;

  // WordPress occasionally answers 5xx under load. Retry with a growing pause
  // before giving up, so a hiccup never turns into an error page
  // (retries skip the cache on purpose).
  for (let attempt = 0; attempt <= BACKOFF_MS.length; attempt++) {
    try {
      res = await withSlot(() =>
        fetch(
          url,
          attempt === 0
            ? { headers, next: { revalidate: REVALIDATE, tags: [tags.site(site), ...cacheTags] } }
            : { headers, cache: "no-store" },
        ),
      );
      if (res.status < 500) break;
    } catch (error) {
      lastError = error;
      res = null;
    }
    if (attempt < BACKOFF_MS.length) await sleep(BACKOFF_MS[attempt]);
  }

  if (!res) throw new Error(`WordPress unreachable for ${path}: ${String(lastError)}`);
  if (!res.ok) {
    // 400: page number past the end. 401/403: endpoint closed by a security plugin.
    if ([400, 401, 403, 404].includes(res.status)) return { data: null, totalPages: 0 };
    throw new Error(`WordPress ${res.status} for ${path} (after ${BACKOFF_MS.length} retries)`);
  }
  return {
    data: await res.json(),
    totalPages: Number(res.headers.get("x-wp-totalpages") ?? 1),
  };
}

const wpFetch = (site: SiteConfig, path: string, cacheTags: string[]) =>
  apiFetch(site, `wp/v2/${path}`, cacheTags);

export function toPath(url: string | undefined): string {
  if (!url) return "/";
  try {
    return new URL(url, "https://x").pathname;
  } catch {
    return "/";
  }
}

/**
 * Media library URLs (https://cms.../wp-content/uploads/x.jpg, or the same on
 * the public domain) become relative paths. The browser then asks the public
 * site for them and proxy.ts forwards the request to WordPress, so the cms
 * address never shows up in pages and images are cached with the site.
 */
export function localAsset(site: SiteConfig, url: string | undefined): string | undefined {
  if (!url) return url;
  try {
    const parsed = new URL(url, site.wpUrl);
    const hosts = [new URL(site.wpUrl).host, ...site.domains];
    if (hosts.includes(parsed.host) && parsed.pathname.startsWith("/wp-content/")) {
      return parsed.pathname + parsed.search;
    }
  } catch {
    /* not a URL: leave as is */
  }
  return url;
}

/** Yoast writes the WordPress address into its schema; show the public one. */
export function publicSchema(site: SiteConfig, schema: unknown): unknown {
  if (!schema) return undefined;
  const wpHost = new URL(site.wpUrl).host;
  if (site.domains.includes(wpHost)) return schema;
  return JSON.parse(
    JSON.stringify(schema)
      .split(site.wpUrl)
      .join(`https://${site.domains[0]}`)
      .split(wpHost)
      .join(site.domains[0]),
  );
}

function decodeEntities(text: string) {
  // Numeric entities are decoded as-is, so typographic quotes and dashes stay
  // exactly as WordPress shows them.
  return text
    .replace(/\[&hellip;\]|&hellip;/g, "…")
    .replace(/&nbsp;/g, " ")
    .replace(/&ndash;/g, "–")
    .replace(/&mdash;/g, "—")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function stripTags(html: string) {
  return decodeEntities(html.replace(/<[^>]+>/g, "")).trim();
}


function mapTerm(site: SiteConfig, raw: any): WpTerm {
  const yoast = raw.yoast_head_json;
  return {
    id: raw.id,
    name: decodeEntities(raw.name ?? ""),
    slug: raw.slug,
    path: toPath(raw.link),
    description: raw.description ? stripTags(raw.description) : undefined,
    seoTitle: yoast?.title,
    seoDescription: yoast?.description,
    schema: publicSchema(site, yoast?.schema),
  };
}

function mapEntry(site: SiteConfig, raw: any): WpEntry {
  const media = raw._embedded?.["wp:featuredmedia"]?.[0];
  const terms: any[] = (raw._embedded?.["wp:term"] ?? []).flat();
  const yoast = raw.yoast_head_json;
  return {
    id: raw.id,
    type: raw.type === "page" ? "page" : "post",
    slug: raw.slug,
    path: toPath(raw.link),
    date: raw.date,
    modified: raw.modified,
    title: stripTags(raw.title?.rendered ?? ""),
    excerpt: stripTags(raw.excerpt?.rendered ?? ""),
    content: renderDivi(raw.content?.rendered ?? ""),
    image: media?.source_url
      ? {
          src: localAsset(
            site,
            media.media_details?.sizes?.medium_large?.source_url ?? media.source_url,
          )!,
          alt: media.alt_text ?? "",
          width: media.media_details?.width,
          height: media.media_details?.height,
        }
      : undefined,
    categories: terms.filter((t) => t?.taxonomy === "category").map((t) => mapTerm(site, t)),
    seo: yoast
      ? {
          title: yoast.title,
          description: yoast.description ?? yoast.og_description,
          ogImage: localAsset(site, yoast.og_image?.[0]?.url),
          schema: publicSchema(site, yoast.schema),
        }
      : undefined,
  };
}

const LIST_FIELDS =
  "_fields=id,type,slug,link,date,modified,title,excerpt,featured_media,_links,_embedded";

/** Lists posts with optional filters (category, tag). */
export async function getPosts(
  site: SiteConfig,
  opts: {
    page?: number;
    perPage?: number;
    restBase?: string;
    filter?: Record<string, string | number>;
  } = {},
): Promise<Paged<WpEntry>> {
  const { page = 1, perPage = PER_PAGE, restBase = "posts", filter = {} } = opts;
  const query = [
    `per_page=${perPage}`,
    `page=${page}`,
    "_embed=wp:featuredmedia",
    LIST_FIELDS,
    ...Object.entries(filter).map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`),
  ].join("&");
  const { data, totalPages } = await wpFetch(site, `${restBase}?${query}`, [tags.list(site)]);
  return { items: (Array.isArray(data) ? data : []).map((raw: any) => mapEntry(site, raw)), totalPages };
}

/** One entry of a post type by slug ("posts", "pages"). */
export async function getBySlug(
  site: SiteConfig,
  restBase: string,
  slug: string,
): Promise<WpEntry | null> {
  const { data } = await wpFetch(
    site,
    `${restBase}?slug=${encodeURIComponent(slug)}&_embed=wp:featuredmedia,wp:term`,
    [tags.entry(site, slug)],
  );
  return Array.isArray(data) && data.length > 0 ? mapEntry(site, data[0]) : null;
}

/** A term by slug from a taxonomy REST base ("categories", "tags"). */
export async function getTermBySlug(
  site: SiteConfig,
  restBase: string,
  slug: string,
): Promise<WpTerm | null> {
  const { data } = await wpFetch(site, `${restBase}?slug=${encodeURIComponent(slug)}`, [
    tags.list(site),
  ]);
  return Array.isArray(data) && data.length > 0 ? mapTerm(site, data[0]) : null;
}

/** Content and SEO fields of one WordPress page (used for the landing page). */
export async function getPageById(
  site: SiteConfig,
  id: number,
): Promise<{
  content: string;
  seoTitle?: string;
  seoDescription?: string;
  ogImage?: string;
  schema?: unknown;
} | null> {
  const { data } = await wpFetch(site, `pages/${id}?_fields=id,content,yoast_head_json`, [
    tags.list(site),
  ]);
  const raw = data as any;
  if (!raw?.content) return null;
  return {
    content: raw.content.rendered ?? "",
    seoTitle: raw.yoast_head_json?.title,
    seoDescription: raw.yoast_head_json?.description,
    ogImage: localAsset(site, raw.yoast_head_json?.og_image?.[0]?.url),
    schema: publicSchema(site, raw.yoast_head_json?.schema),
  };
}

/* ---------- Authors (needs the headless-revalidate plugin, v0.3+) ---------- */

export type WpAuthorPage = Paged<WpEntry> & { name: string; description?: string };

/**
 * An author's posts through the plugin's own REST route. Returns null when
 * the plugin is not installed or the author has no published posts.
 */
export async function getAuthorPosts(
  site: SiteConfig,
  slug: string,
  page: number,
): Promise<WpAuthorPage | null> {
  const { data } = await apiFetch(
    site,
    `headless/v1/writer/${encodeURIComponent(slug)}?page=${page}&per_page=${PER_PAGE}`,
    [tags.list(site)],
  );
  const body = data as any;
  if (!body || !Array.isArray(body.ids)) return null;
  const items =
    body.ids.length > 0
      ? (
          await getPosts(site, {
            perPage: PER_PAGE,
            filter: { include: body.ids.join(","), orderby: "include" },
          })
        ).items
      : [];
  return {
    name: decodeEntities(String(body.name ?? slug)),
    description: body.description ? stripTags(String(body.description)) : undefined,
    items,
    totalPages: Number(body.total_pages ?? 1),
  };
}

/* ---------- Search ---------- */

export type WpSearchHit = { id: number; title: string; path: string; type: string };

export async function searchSite(site: SiteConfig, term: string): Promise<WpSearchHit[]> {
  const q = encodeURIComponent(term.slice(0, 80));
  const { data } = await wpFetch(
    site,
    `search?search=${q}&per_page=30&type=post&subtype=post,page&_fields=id,title,url,subtype`,
    [],
  );
  return (Array.isArray(data) ? data : []).map((hit: any) => ({
    id: hit.id,
    title: stripTags(hit.title ?? ""),
    path: toPath(hit.url),
    type: hit.subtype,
  }));
}
