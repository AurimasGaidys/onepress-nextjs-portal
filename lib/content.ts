import sanitizeHtml from "sanitize-html";
import type { SiteConfig } from "@/sites/types";
import { localAsset } from "@/lib/wp";

/**
 * Cleans WordPress HTML before it is rendered:
 * - strips scripts, inline event handlers and unknown tags
 * - turns absolute links to the WordPress host into relative links,
 *   so visitors stay on the Next.js site
 */
export function prepareContent(
  site: SiteConfig,
  html: string,
  extra: { extraTags?: string[]; extraAttributes?: Record<string, string[]> } = {},
): string {
  const wpHosts = new Set([new URL(site.wpUrl).host, ...site.domains]);

  const wpHost = new URL(site.wpUrl).host;
  const clean = sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      "img",
      "figure",
      "figcaption",
      "iframe",
      "picture",
      "source",
      "video",
      "audio",
      ...(extra.extraTags ?? []),
    ]),
    allowedAttributes: {
      "*": ["class", "id", "style"],
      a: ["href", "title", "target", "rel"],
      img: ["src", "srcset", "sizes", "alt", "width", "height", "loading", "decoding"],
      source: ["src", "srcset", "sizes", "type", "media"],
      iframe: ["src", "width", "height", "allow", "allowfullscreen", "frameborder", "title", "loading"],
      video: ["src", "controls", "poster", "width", "height"],
      audio: ["src", "controls"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
      ...(extra.extraAttributes ?? {}),
    },
    allowedStyles: {
      "*": {
        "text-align": [/^(left|right|center|justify)$/],
        width: [/^\d+(px|%|em|rem)$/],
        "max-width": [/^\d+(px|%|em|rem)$/],
      },
    },
    allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com", "player.vimeo.com", "www.google.com"],
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href;
        if (href) {
          try {
            const url = new URL(href, site.wpUrl);
            if (wpHosts.has(url.host)) {
              // Internal links and media files both become relative.
              attribs.href = url.pathname + url.search + url.hash;
            } else {
              attribs.rel = "noopener";
            }
          } catch {
            /* leave odd hrefs untouched */
          }
        }
        return { tagName, attribs };
      },
      img: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          ...(attribs.src ? { src: localAsset(site, attribs.src)! } : {}),
          ...(attribs.srcset ? { srcset: localSrcset(site, attribs.srcset) } : {}),
          loading: attribs.loading ?? "lazy",
          decoding: "async",
        },
      }),
      source: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          ...(attribs.src ? { src: localAsset(site, attribs.src)! } : {}),
          ...(attribs.srcset ? { srcset: localSrcset(site, attribs.srcset) } : {}),
        },
      }),
      video: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          ...(attribs.src ? { src: localAsset(site, attribs.src)! } : {}),
          ...(attribs.poster ? { poster: localAsset(site, attribs.poster)! } : {}),
        },
      }),
    },
  });
  // Any remaining mention of the WordPress hostname (e.g. inside a query
  // string of an outside link) is shown as the public domain.
  return wpHost === site.domains[0] ? clean : clean.split(wpHost).join(site.domains[0]);
}

function localSrcset(site: SiteConfig, srcset: string): string {
  return srcset
    .split(",")
    .map((candidate) => {
      const [url, ...descriptor] = candidate.trim().split(/\s+/);
      return [localAsset(site, url), ...descriptor].join(" ");
    })
    .join(", ");
}

const SCRIPT_BLOCK = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
const ATTRIBUTE = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const MAX_JSON_LD_CHARS = 100_000;
const MAX_JSON_LD_BLOCKS = 20;

/** True when the tag's own `type` attribute (not data-type etc.) is JSON-LD. */
function isJsonLdScript(attrs: string): boolean {
  for (const m of attrs.matchAll(ATTRIBUTE)) {
    if (m[1].toLowerCase() !== "type") continue;
    const value = (m[2] ?? m[3] ?? m[4] ?? "").trim().toLowerCase();
    return value.split(";")[0].trim() === "application/ld+json";
  }
  return false;
}

/**
 * Takes schema.org JSON-LD blocks that editors placed in the article body
 * (e.g. Event markup on season pages) out of the HTML, so the sanitiser does
 * not drop them. Each block must parse as JSON; invalid ones are discarded.
 * The parsed objects are re-serialised by <JsonLd>, which escapes "<", so no
 * markup from the block itself ever reaches the page.
 */
export function extractJsonLd(html: string): { html: string; schemas: unknown[] } {
  const schemas: unknown[] = [];
  const rest = html.replace(SCRIPT_BLOCK, (all, attrs: string, body: string) => {
    // Other scripts stay in place; the sanitiser removes them as before.
    if (!isJsonLdScript(attrs)) return all;
    if (body.length > MAX_JSON_LD_CHARS || schemas.length >= MAX_JSON_LD_BLOCKS) return "";
    try {
      const parsed: unknown = JSON.parse(body.trim());
      // Serialise now: a structure too deep to stringify is dropped here
      // instead of failing the page render later in <JsonLd>.
      if (parsed !== null && typeof parsed === "object") {
        JSON.stringify(parsed);
        schemas.push(parsed);
      }
    } catch {
      /* invalid or unserialisable JSON: drop it, as the sanitiser would */
    }
    return "";
  });
  return { html: rest, schemas };
}

/** Returns the first element (with its children) that carries the given class. */
export function extractBlock(html: string, className: string): string | null {
  const open = new RegExp(`<(div|section)\\b[^>]*class="[^"]*\\b${className}\\b(?![-_\\w])[^"]*"[^>]*>`, "i");
  const match = open.exec(html);
  if (!match) return null;
  const tag = match[1].toLowerCase();
  const token = new RegExp(`<(/?)${tag}\\b[^>]*>`, "gi");
  token.lastIndex = match.index;
  let depth = 0;
  let m: RegExpExecArray | null;
  while ((m = token.exec(html))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(match.index, token.lastIndex);
  }
  return null;
}

/** Like prepareContent, but also keeps the search form of a landing block. */
export function prepareLandingBlock(site: SiteConfig, html: string): string {
  const cleaned = prepareContent(site, html, {
    extraTags: ["form", "input", "button", "label"],
    extraAttributes: {
      form: ["action", "method", "role"],
      input: ["type", "name", "placeholder", "aria-label", "required"],
      button: ["type"],
      label: ["for"],
    },
  });
  // Every form in the block is a site search: send it to our search page.
  return cleaned.replace(/<form\b([^>]*)>/gi, (_all, attrs: string) => {
    const rest = attrs.replace(/\s(action|method)="[^"]*"/gi, "");
    return `<form${rest} action="/search/" method="get">`;
  });
}

export function formatDate(iso: string): string {
  return iso.slice(0, 10);
}
