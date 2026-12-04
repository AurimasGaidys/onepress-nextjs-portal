import type { NextRequest } from "next/server";
import { getSite } from "@/sites";
import { REVALIDATE, tags } from "@/lib/wp";

const ALLOWED = [
  /^\/(sitemap_index|[a-z0-9_-]+-sitemap\d*)\.xml$/i,
  /^\/(.+\/)?feed\/(rss2?\/|atom\/|rdf\/)?$/i,
];

/**
 * Re-serves Yoast sitemaps and RSS feeds from WordPress under the public
 * domain. Only reachable through proxy.ts, and only for the patterns above.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ site: string; path: string[] }> },
) {
  const { site: siteId, path: segments } = await params;
  const site = getSite(siteId);
  const joined = `/${segments.join("/")}`;
  // Sitemaps are files; feeds are directories with a trailing slash.
  const path = /\.xml$/i.test(joined) ? joined : `${joined}/`;
  if (!site || path.includes("..") || !ALLOWED.some((re) => re.test(path))) {
    return new Response("Not found", { status: 404 });
  }

  const upstream = await fetch(`${site.wpUrl}${path}`, {
    next: { revalidate: REVALIDATE, tags: [tags.site(site), tags.list(site)] },
  });
  if (!upstream.ok) return new Response("Not found", { status: 404 });

  const publicOrigin = `https://${site.domains[0]}`;
  let body = await upstream.text();

  // Point every URL at the public domain (matters once WordPress moves to cms.*).
  if (site.wpUrl !== publicOrigin) {
    body = body.split(site.wpUrl).join(publicOrigin);
    // Bare mentions of the WordPress hostname too (e.g. inside query strings).
    body = body.split(new URL(site.wpUrl).host).join(site.domains[0]);
  }
  // The XSL stylesheet lives in a WordPress plugin folder we do not expose.
  body = body.replace(/<\?xml-stylesheet[^>]*\?>/i, "");
  // Drop sitemap files for sections this site does not serve (see sitemapExclude).
  const excluded = site.sitemapExclude ?? [];
  if (excluded.some((name) => new RegExp(`^/${name}-sitemap\\d*\\.xml$`, "i").test(path))) {
    return new Response("Not found", { status: 404 });
  }
  if (path === "/sitemap_index.xml") {
    for (const name of excluded) {
      body = body.replace(
        new RegExp(`<sitemap>\\s*<loc>[^<]*/${name}-sitemap\\d*\\.xml</loc>[\\s\\S]*?</sitemap>`, "gi"),
        "",
      );
    }
  }

  return new Response(body, {
    headers: {
      "Content-Type": upstream.headers.get("content-type") ?? "application/xml; charset=UTF-8",
      "Cache-Control": `public, s-maxage=${REVALIDATE}, stale-while-revalidate=86400`,
      "Cache-Tag": `site-${site.id}`,
    },
  });
}
