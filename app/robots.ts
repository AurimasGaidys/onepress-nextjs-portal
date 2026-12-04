import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { getSite, getSiteIdByHost } from "@/sites";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = ((await headers()).get("host") ?? "").split(":")[0].toLowerCase();
  const site = getSite(getSiteIdByHost(host));
  // Test deployments and any address other than the canonical domain stay
  // closed to crawlers.
  if (process.env.SITE_NOINDEX === "1" || !site || host !== site.domains[0]) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/search/"] },
    sitemap: `https://${site.domains[0]}/sitemap_index.xml`,
  };
}
