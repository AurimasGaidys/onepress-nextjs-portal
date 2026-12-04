import type { SiteConfig } from "./types";
import { cityquest } from "./cityquest";

/** Register a new site: add its config file and list it here. */
export const sites: Record<string, SiteConfig> = {
  [cityquest.id]: cityquest,
};

export function getSite(id: string): SiteConfig | undefined {
  return sites[id];
}

export function getSiteIdByHost(host: string | null): string {
  const hostname = (host ?? "").split(":")[0].toLowerCase();
  for (const site of Object.values(sites)) {
    if (site.domains.includes(hostname)) return site.id;
  }
  return process.env.DEFAULT_SITE ?? Object.keys(sites)[0];
}
