/**
 * Divi pages come through the WordPress REST API as raw shortcodes
 * ([et_pb_section]...[/et_pb_section]) instead of HTML. This turns them into
 * plain, readable HTML: headings, text, images and buttons are kept, layout
 * wrappers and styling attributes are dropped.
 */

const QUOTE = "(?:&#8220;|&#8221;|&#8243;|&#8222;|&quot;|\"|“|”|″)";
const ATTR = new RegExp(`([a-z0-9_]+)=${QUOTE}([\\s\\S]*?)${QUOTE}(?=\\s|$)`, "gi");
const TAG = /\[(\/?)(et_pb_[a-z0-9_]+)((?:\s[^\]]*)?)\]/gi;

/** Modules that only make sense inside WordPress and are left out. */
const DROP = new Set([
  "et_pb_blog",
  "et_pb_sidebar",
  "et_pb_search",
  "et_pb_comments",
  "et_pb_post_nav",
  "et_pb_shop",
  "et_pb_wc_add_to_cart",
  "et_pb_contact_form",
  "et_pb_contact_field",
  "et_pb_signup",
  "et_pb_login",
  "et_pb_map",
  "et_pb_map_pin",
  "et_pb_divider",
  "et_pb_social_media_follow",
  "et_pb_social_media_follow_network",
]);

function attrs(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of raw.matchAll(ATTR)) {
    out[m[1].toLowerCase()] = m[2]
      .replace(/%22/g, "&quot;")
      .replace(/%91/g, "[")
      .replace(/%93/g, "]")
      .replace(/</g, "&lt;");
  }
  return out;
}

const safeUrl = (url: string | undefined) =>
  url && /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(url) ? url.replace(/"/g, "%22") : undefined;

const level = (value: string | undefined, fallback: string) =>
  /^h[1-6]$/i.test(value ?? "") ? value!.toLowerCase() : fallback;

function open(name: string, a: Record<string, string>): string {
  switch (name) {
    case "et_pb_fullwidth_header":
    case "et_pb_post_title": {
      let html = a.title ? `<${level(a.title_level, "h1")}>${a.title}</${level(a.title_level, "h1")}>` : "";
      if (a.subhead) html += `<p><strong>${a.subhead}</strong></p>`;
      return html;
    }
    case "et_pb_heading":
      return a.title ? `<${level(a.title_level, "h2")}>${a.title}</${level(a.title_level, "h2")}>` : "";
    case "et_pb_image":
    case "et_pb_fullwidth_image": {
      const src = safeUrl(a.src);
      if (!src) return "";
      const img = `<img src="${src}" alt="${a.alt ?? ""}">`;
      const href = safeUrl(a.url);
      return `<figure>${href ? `<a href="${href}">${img}</a>` : img}</figure>`;
    }
    case "et_pb_button": {
      const href = safeUrl(a.button_url);
      return href && a.button_text ? `<p><a class="button" href="${href}">${a.button_text}</a></p>` : "";
    }
    case "et_pb_blurb": {
      const src = safeUrl(a.image);
      return (src ? `<figure><img src="${src}" alt="${a.alt ?? ""}"></figure>` : "") + (a.title ? `<h3>${a.title}</h3>` : "");
    }
    case "et_pb_toggle":
    case "et_pb_accordion_item":
    case "et_pb_tab":
    case "et_pb_slide":
    case "et_pb_testimonial":
    case "et_pb_pricing_table":
      return a.title || a.heading || a.author ? `<h3>${a.title ?? a.heading ?? a.author}</h3>` : "";
    case "et_pb_video": {
      const src = safeUrl(a.src);
      return src ? `<p><a href="${src}">${src}</a></p>` : "";
    }
    case "et_pb_cta":
      return a.title ? `<h2>${a.title}</h2>` : "";
    default:
      return "";
  }
}

function close(name: string, a: Record<string, string>): string {
  if (name === "et_pb_fullwidth_header" || name === "et_pb_cta") {
    const buttons: string[] = [];
    for (const [text, url] of [
      [a.button_one_text ?? a.button_text, a.button_one_url ?? a.button_url],
      [a.button_two_text, a.button_two_url],
    ]) {
      const href = safeUrl(url);
      if (text && href) buttons.push(`<a class="button" href="${href}">${text}</a>`);
    }
    return buttons.length ? `<p>${buttons.join(" ")}</p>` : "";
  }
  return "";
}

export function renderDivi(html: string): string {
  if (!html.includes("[et_pb_")) return html;

  const stack: { name: string; attrs: Record<string, string>; start: number }[] = [];
  let out = "";
  let last = 0;
  for (const m of html.matchAll(TAG)) {
    const [whole, slash, rawName, rawAttrs] = m;
    const name = rawName.toLowerCase();
    out += html.slice(last, m.index);
    last = m.index + whole.length;

    if (!slash) {
      const a = attrs(rawAttrs ?? "");
      stack.push({ name, attrs: a, start: out.length });
      if (!DROP.has(name)) out += open(name, a);
    } else {
      // Close the nearest matching module (Divi nests cleanly, but be tolerant).
      let i = stack.length - 1;
      while (i >= 0 && stack[i].name !== name) i--;
      if (i === -1) continue;
      const frame = stack[i];
      stack.length = i;
      if (DROP.has(name)) out = out.slice(0, frame.start);
      else out += close(name, frame.attrs);
    }
  }
  out += html.slice(last);
  // Empty paragraphs left behind by removed wrappers.
  return out.replace(/<p>\s*(<span><\/span>)?\s*<\/p>/g, "");
}
