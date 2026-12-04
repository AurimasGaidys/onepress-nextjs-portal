import type { SiteConfig } from "@/sites/types";
import {
  getAuthorPosts,
  getBySlug,
  getPosts,
  getTermBySlug,
  type WpEntry,
} from "@/lib/wp";

/**
 * Maps every public WordPress URL shape to content, so no URL that worked
 * on the old site returns 404 on the new one:
 *
 *   /{slug}/                          post or page
 *   /{parent}/{child}/                nested page
 *   /category/{a}/{b}/[page/N/]       category archive (nested allowed)
 *   /tag/{slug}/[page/N/]             tag archive
 *   /author/{slug}/                   author page
 *   removed sections (site.redirects) permanent redirect to a living page
 *   /page/N/, /2026/12/, other views  permanent redirect to a real page
 */

export type Archive = {
  kind: "archive";
  title: string;
  description?: string;
  seoTitle?: string;
  seoDescription?: string;
  items: WpEntry[];
  page: number;
  totalPages: number;
  /** Yoast structured data for the archive, if any. */
  schema?: unknown;
  /** Path of page 1, with trailing slash. */
  basePath: string;
  noindex?: boolean;
};

export type Resolved =
  | { kind: "entry"; entry: WpEntry }
  | Archive
  | { kind: "redirect"; to: string }
  | null;

const SLUG = /^[\p{L}\p{N}%_.~-]+$/u;

/** Compares a WordPress permalink path with the requested one (case and encoding insensitive). */
function samePath(a: string, b: string) {
  const norm = (x: string) => {
    try {
      return decodeURI(x).toLowerCase();
    } catch {
      return x.toLowerCase();
    }
  };
  return norm(a) === norm(b);
}

function splitPage(segments: string[]): { rest: string[]; page: number } | null {
  const i = segments.lastIndexOf("page");
  if (i === -1 || i !== segments.length - 2) return { rest: segments, page: 1 };
  const n = Number(segments[i + 1]);
  if (!Number.isInteger(n) || n < 1) return null;
  return { rest: segments.slice(0, i), page: n };
}

const join = (segments: string[]) => `/${segments.join("/")}/`;

async function archive(
  base: Omit<Archive, "kind" | "items" | "totalPages" | "page">,
  page: number,
  load: (page: number) => Promise<{ items: WpEntry[]; totalPages: number }>,
): Promise<Resolved> {
  if (page === 1) {
    const { items, totalPages } = await load(1);
    return { kind: "archive", ...base, items, totalPages, page };
  }
  const { items, totalPages } = await load(page);
  // WordPress answers 404 for a page past the end; we send visitors to page 1.
  if (items.length === 0) return { kind: "redirect", to: base.basePath };
  return { kind: "archive", ...base, items, totalPages, page };
}

export async function resolvePath(site: SiteConfig, rawSegments: string[]): Promise<Resolved> {
  const segments = rawSegments.map((s) => decodeURIComponent(s).toLowerCase());
  if (segments.some((s) => !SLUG.test(s))) return null;

  const split = splitPage(segments);
  if (!split) return null;
  const { rest, page } = split;
  const requested = join(rest);

  // /page/N/ of the front page, and date archives (/2026/, /2026/12/, ...)
  if (rest.length === 0) return { kind: "redirect", to: "/" };
  if (/^\d{4}$/.test(rest[0]) && rest.slice(1).every((s) => /^\d{1,2}$/.test(s))) {
    return { kind: "redirect", to: "/" };
  }

  // Sections that were removed from the site (see `redirects` in the site config).
  for (const rule of site.redirects ?? []) {
    if (requested.startsWith(rule.from)) return { kind: "redirect", to: rule.to };
  }

  const [head] = rest;
  const last = rest[rest.length - 1];

  if (head === "category" && rest.length >= 2) {
    const term = await getTermBySlug(site, "categories", last);
    if (!term) return null;
    if (!samePath(term.path, requested)) return { kind: "redirect", to: term.path };
    return archive(
      {
        title: term.name,
        description: term.description,
        seoTitle: term.seoTitle,
        seoDescription: term.seoDescription,
        schema: term.schema,
        basePath: term.path,
      },
      page,
      (p) => getPosts(site, { page: p, filter: { categories: term.id } }),
    );
  }

  if (head === "tag" && rest.length === 2) {
    const term = await getTermBySlug(site, "tags", last);
    if (!term) return null;
    return archive(
      {
        title: term.name,
        description: term.description,
        seoTitle: term.seoTitle,
        seoDescription: term.seoDescription,
        schema: term.schema,
        basePath: term.path,
      },
      page,
      (p) => getPosts(site, { page: p, filter: { tags: term.id } }),
    );
  }

  if (head === "author" && rest.length === 2) {
    const basePath = `/author/${last}/`;
    // Real archive, when the WordPress plugin provides the author's posts.
    const first = await getAuthorPosts(site, last, 1);
    if (first) {
      return archive(
        {
          title: first.name,
          description: first.description,
          seoTitle: `${first.name}, Author at ${site.name}`,
          basePath,
        },
        page,
        async (p) => (p === 1 ? first : ((await getAuthorPosts(site, last, p)) ?? { items: [], totalPages: 0 })),
      );
    }
    // Fallback without the plugin: known authors get a page with the latest
    // articles, kept out of the search index because it is not their archive.
    const author = site.authors?.[last];
    if (!author) return null;
    if (page > 1) return { kind: "redirect", to: basePath };
    return archive({ title: author.name, basePath, noindex: true }, 1, async () => ({
      items: (await getPosts(site, { page: 1 })).items,
      totalPages: 1,
    }));
  }

  // Posts and pages. Single entries have no /page/N/ of their own.
  if (page > 1) return { kind: "redirect", to: requested };
  const entry =
    (rest.length === 1 ? await getBySlug(site, "posts", last) : null) ??
    (await getBySlug(site, "pages", last));
  if (!entry) return null;
  // Wrong parent path or a bare child slug: send to the canonical address.
  if (!samePath(entry.path, requested)) return { kind: "redirect", to: entry.path };
  return { kind: "entry", entry };
}
