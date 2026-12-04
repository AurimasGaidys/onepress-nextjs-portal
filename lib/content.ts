import sanitizeHtml from "sanitize-html";
import type { SiteConfig } from "@/sites/types";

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

  return sanitizeHtml(html, {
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
            const isUpload = url.pathname.startsWith("/wp-content/");
            if (wpHosts.has(url.host) && !isUpload) {
              attribs.href = url.pathname + url.search + url.hash;
            } else if (!wpHosts.has(url.host)) {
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
        attribs: { ...attribs, loading: attribs.loading ?? "lazy", decoding: "async" },
      }),
    },
  });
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
