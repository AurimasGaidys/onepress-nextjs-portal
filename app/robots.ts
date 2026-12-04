import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { resolveRequest } from "@/sites";

export default async function robots(): Promise<MetadataRoute.Robots> {
  const { site, kind } = resolveRequest(await headers());
  // Test deployments and any address other than the canonical domain stay
  // closed to crawlers.
  if (process.env.SITE_NOINDEX === "1" || !site || kind !== "canonical") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/search/"] },
    sitemap: `https://${site.domains[0]}/sitemap_index.xml`,
  };
}
