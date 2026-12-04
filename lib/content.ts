import sanitizeHtml from "sanitize-html";
import type { SiteConfig } from "@/sites/types";

/**
 * Cleans WordPress HTML before it is rendered:
 * - strips scripts, inline event handlers and unknown tags
 * - turns absolute links to the WordPress host into relative links,
 *   so visitors stay on the Next.js site
 */
export function prepareContent(site: SiteConfig, html: string): string {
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

export function formatDate(iso: string): string {
  return iso.slice(0, 10);
}
