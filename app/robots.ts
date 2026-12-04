import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { getSite, getSiteIdByHost } from "@/sites";

export default async function robots(): Promise<MetadataRoute.Robots> {
  if (process.env.SITE_NOINDEX === "1") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  const site = getSite(getSiteIdByHost((await headers()).get("host")));
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/search/"] },
    sitemap: site ? `https://${site.domains[0]}/sitemap_index.xml` : undefined,
  };
}
