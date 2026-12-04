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

type HeaderBag = { get(name: string): string | null };

/**
 * Host names this request may have been made for. Behind a load balancer
 * (Firebase App Hosting, Cloud Run) the `host` header is an internal name and
 * the public one arrives in `x-forwarded-host`, so both are considered.
 */
export function requestHosts(headers: HeaderBag): string[] {
  const raw = [headers.get("x-forwarded-host"), headers.get("host")];
  const hosts = raw
    .flatMap((value) => (value ?? "").split(","))
    .map((value) => value.trim().split(":")[0].toLowerCase())
    .filter(Boolean);
  return [...new Set(hosts)];
}

/**
 * Resolves the site and how this request relates to its canonical domain:
 * - "canonical": the public domain (indexable)
 * - "alias": another listed domain such as www (redirect to canonical)
 * - "local": localhost during development
 * - "other": anything else, e.g. *.hosted.app test addresses (noindex)
 */
export function resolveRequest(headers: HeaderBag): {
  site: SiteConfig | undefined;
  siteId: string;
  kind: "canonical" | "alias" | "local" | "other";
} {
  const hosts = requestHosts(headers);
  for (const site of Object.values(sites)) {
    if (hosts.includes(site.domains[0])) return { site, siteId: site.id, kind: "canonical" };
  }
  for (const site of Object.values(sites)) {
    if (hosts.some((host) => site.domains.includes(host))) {
      return { site, siteId: site.id, kind: "alias" };
    }
  }
  const siteId = process.env.DEFAULT_SITE ?? Object.keys(sites)[0];
  const local = hosts.length > 0 && hosts.every((h) => h === "localhost" || h === "127.0.0.1");
  return { site: sites[siteId], siteId, kind: local ? "local" : "other" };
}
