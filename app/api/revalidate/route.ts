import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { getSite } from "@/sites";
import { tags } from "@/lib/wp";

/**
 * Called by the WordPress plugin when a post is published, updated or deleted.
 *   POST /api/revalidate/   (keep the trailing slash)
 *   Header: x-revalidate-secret: <REVALIDATE_SECRET>
 *   Body:   { "site": "cityquest", "slug": "my-article", "path": "/my-article/", "categories": ["news"] }
 * 1. Refreshes the Next.js cache for that article and the listing pages.
 * 2. Purges the same URLs from Cloudflare (if a token and zone id are set).
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET ?? "";
  const given = request.headers.get("x-revalidate-secret") ?? "";
  const a = Buffer.from(secret);
  const b = Buffer.from(given);
  if (!secret || a.length !== b.length || !timingSafeEqual(a, b)) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    site?: string;
    slug?: string;
    path?: string;
    categories?: string[];
  } | null;
  const site = body?.site ? getSite(body.site) : undefined;
  if (!site) return NextResponse.json({ ok: false, error: "unknown site" }, { status: 400 });

  const slug = /^[a-z0-9-%_]+$/i.test(body?.slug ?? "") ? body!.slug! : undefined;
  const categories = (body?.categories ?? []).filter((c) => /^[a-z0-9-%_]+$/i.test(c));

  // 1. Next.js cache
  const paths = ["/"];
  revalidateTag(tags.list(site), { expire: 0 });
  revalidatePath(`/${site.id}`);
  if (slug) {
    revalidateTag(tags.entry(site, slug), { expire: 0 });
    // The permalink path covers events, products and nested pages too.
    const given = body?.path ?? "";
    const path = /^\/[a-z0-9\-%_./]*\/$/i.test(given) && !given.includes("..") ? given : `/${slug}/`;
    revalidatePath(`/${site.id}${path.replace(/\/$/, "")}`);
    paths.push(path);
  }
  for (const c of categories) {
    revalidatePath(`/${site.id}/category/${c}`);
    paths.push(`/category/${c}/`);
  }

  // 2. Cloudflare edge cache
  const purged = await purgeCloudflare(
    site.cfZoneEnv ? process.env[site.cfZoneEnv] : undefined,
    site.domains.flatMap((d) => paths.map((p) => `https://${d}${p}`)),
  );

  return NextResponse.json({ ok: true, site: site.id, paths, cloudflare: purged });
}

async function purgeCloudflare(zoneId: string | undefined, urls: string[]) {
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (!token || !zoneId) return "skipped";
  const res = await fetch(`https://api.cloudflare.com/client/v4/zones/${zoneId}/purge_cache`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    // Cloudflare accepts up to 100 URLs per request.
    body: JSON.stringify({ files: urls.slice(0, 100) }),
  });
  return res.ok ? "purged" : `failed (${res.status})`;
}
