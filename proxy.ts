import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSite, getSiteIdByHost } from "./sites";

const SITEMAP = /^\/(sitemap_index|[a-z0-9_-]+-sitemap\d*)\.xml$/i;
const FEED = /^\/(.+\/)?feed\/(rss2?\/|atom\/|rdf\/)?$/i;
const PASS_THROUGH = new Set(["/robots.txt", "/favicon.ico"]);

/**
 * Runs before every page request:
 * 1. hostname -> site, then rewrite cityquest.lt/x/ to /cityquest/x/
 *    (the site id becomes a route param, so pages stay cacheable)
 * 2. keeps old WordPress URLs alive: sitemaps, feeds, uploads, ?s= search
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get("host");
  const siteId = getSiteIdByHost(host);
  const site = getSite(siteId);
  const url = request.nextUrl.clone();
  const { pathname, searchParams } = url;

  // Only the canonical domain may be indexed. Other listed domains (www, test
  // aliases) redirect to it; unknown hosts such as *.hosted.app are served
  // with a noindex header so search engines never see a duplicate site.
  const hostname = (host ?? "").split(":")[0].toLowerCase();
  const canonical = site?.domains[0];
  const isLocal = hostname === "localhost" || hostname === "127.0.0.1";
  if (site && canonical && hostname !== canonical && site.domains.includes(hostname)) {
    return NextResponse.redirect(`https://${canonical}${pathname}${url.search}`, 308);
  }
  if (PASS_THROUGH.has(pathname)) return NextResponse.next();
  const noindex = !isLocal && hostname !== canonical;
  const finish = (response: NextResponse) => {
    if (noindex) response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  };

  // Media library files are still served by WordPress.
  if (pathname.startsWith("/wp-content/uploads/") && site) {
    const wp = new URL(site.wpUrl);
    if (wp.host !== (host ?? "").toLowerCase()) {
      return finish(NextResponse.rewrite(new URL(pathname, wp)));
    }
  }

  // Old WordPress search URL: /?s=term
  if (pathname === "/" && searchParams.has("s")) {
    const target = new URL("/search/", request.url);
    target.searchParams.set("s", searchParams.get("s") ?? "");
    return NextResponse.redirect(target, 308);
  }

  if (pathname === "/sitemap.xml") {
    return NextResponse.redirect(new URL("/sitemap_index.xml", request.url), 308);
  }

  // Yoast sitemaps and RSS feeds are fetched from WordPress and re-served.
  if (SITEMAP.test(pathname) || FEED.test(pathname)) {
    return finish(
      NextResponse.rewrite(new URL(`/api/wp-passthrough/${siteId}${pathname}`, request.url)),
    );
  }

  url.pathname = `/${siteId}${pathname}`;
  const response = NextResponse.rewrite(url);
  // Lets Cloudflare purge a whole site with one tag.
  response.headers.set("Cache-Tag", `site-${siteId}`);
  return finish(response);
}

export const config = {
  matcher: ["/((?!_next/|api/).*)"],
};
