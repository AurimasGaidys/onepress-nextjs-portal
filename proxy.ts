import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSiteIdByHost } from "./sites";

/**
 * Maps the request hostname to a site and rewrites
 *   cityquest.lt/some-article/  ->  /cityquest/some-article/
 * The site id becomes a route param, so pages stay cacheable (ISR)
 * instead of reading headers at render time.
 */
export function proxy(request: NextRequest) {
  const siteId = getSiteIdByHost(request.headers.get("host"));
  const url = request.nextUrl.clone();
  url.pathname = `/${siteId}${url.pathname}`;

  const response = NextResponse.rewrite(url);
  // Lets Cloudflare purge a whole site with one tag.
  response.headers.set("Cache-Tag", `site-${siteId}`);
  return response;
}

export const config = {
  // Skip Next internals, API routes and files with an extension.
  matcher: ["/((?!_next/|api/|.*\\.[a-zA-Z0-9]+$).*)"],
};
