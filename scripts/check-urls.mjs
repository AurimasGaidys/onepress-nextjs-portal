#!/usr/bin/env node
/**
 * Launch safety check: every URL in the live site's sitemap must answer on
 * the new site, and SEO tags must match.
 *
 *   node scripts/check-urls.mjs --source https://cityquest.lt --target http://localhost:3000
 *
 * Options:
 *   --posts 300        how many URLs to sample from each post-sitemap file ("all" = every URL)
 *   --seo 40           how many pages to compare title / canonical / description / h1
 *   --concurrency 6    parallel requests
 *   --ignore description   SEO fields to leave out of the comparison (comma separated)
 *
 * Exit code 1 when any URL fails, so it can gate a deploy.
 */
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => {
    if (a.startsWith("--")) acc.push([a.slice(2), all[i + 1] ?? "1"]);
    return acc;
  }, []),
);
const SOURCE = (args.source ?? "https://cityquest.lt").replace(/\/$/, "");
const TARGET = (args.target ?? "http://localhost:3000").replace(/\/$/, "");
const POSTS = args.posts ?? "300";
const SEO = Number(args.seo ?? 40);
const CONCURRENCY = Number(args.concurrency ?? 6);
const UA = { "user-agent": "Mozilla/5.0 (onepress-url-check)" };

async function get(url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { headers: UA, redirect: "manual", signal: AbortSignal.timeout(90000) });
      return { status: res.status, location: res.headers.get("location"), text: await res.text() };
    } catch (error) {
      if (attempt === 1) return { status: 0, location: null, text: "", error: String(error) };
    }
  }
}

async function pool(items, worker) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await worker(items[i], i);
        if ((i + 1) % 100 === 0) console.error(`  ...${i + 1}/${items.length}`);
      }
    }),
  );
  return results;
}

// Deterministic sample so repeated runs test the same URLs.
function sample(list, n) {
  if (n >= list.length) return list;
  const step = list.length / n;
  return Array.from({ length: n }, (_, i) => list[Math.floor(i * step)]);
}

const locs = (xml) => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
const pagesOnly = (xml) => [...xml.matchAll(/<url>\s*<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);

/* ---------- 1. Collect URLs from the live sitemap ---------- */

const index = await get(`${SOURCE}/sitemap_index.xml`);
if (index.status !== 200) {
  console.error(`Cannot read ${SOURCE}/sitemap_index.xml (status ${index.status})`);
  process.exit(2);
}
const groups = [];
for (const mapUrl of locs(index.text)) {
  const name = mapUrl.split("/").pop();
  const urls = pagesOnly((await get(mapUrl)).text).map((u) => new URL(u).pathname);
  const isPosts = /^post-sitemap/.test(name);
  const picked = isPosts && POSTS !== "all" ? sample(urls, Number(POSTS)) : urls;
  groups.push({ name, total: urls.length, paths: picked });
}

// URL shapes that are not in the sitemap but existed on WordPress.
groups.push({
  name: "extra WordPress URLs",
  total: 0,
  paths: [
    "/sitemap_index.xml",
    "/post-sitemap.xml",
    "/page-sitemap.xml",
    "/robots.txt",
    "/feed/",
    "/comments/feed/",
    "/?s=test",
    "/page/2/",
    "/2026/",
    "/events/list/",
    ...groups
      .filter((g) => /^(category|post_tag)-sitemap/.test(g.name))
      .flatMap((g) => g.paths.slice(0, 3).flatMap((p) => [`${p}page/2/`, `${p}feed/`])),
  ],
});

/* ---------- 2. Request each one on the new site ---------- */

let failures = 0;
let flakyTotal = 0;
const redirects = [];
console.log(`Source ${SOURCE}  ->  target ${TARGET}\n`);
for (const group of groups) {
  const results = await pool(group.paths, async (path) => {
    // Request the path and follow one redirect, as a browser or crawler would.
    const visit = async () => {
      let res = await get(TARGET + path);
      let via = null;
      if ([301, 302, 307, 308].includes(res.status) && res.location) {
        const next = new URL(res.location, TARGET);
        via = next.pathname + next.search;
        res = await get(next.href);
      }
      return { res, via };
    };
    let { res, via } = await visit();
    // A 5xx is usually WordPress being slow, not a missing route: wait and retry,
    // and report it separately so it is not mistaken for a broken URL.
    let flaky = false;
    for (let retry = 0; retry < 2 && res.status >= 500; retry++) {
      await new Promise((resolve) => setTimeout(resolve, 8000));
      ({ res, via } = await visit());
      flaky = true;
    }
    return { path, status: res.status, via, flaky };
  });
  const bad = results.filter((r) => r.status !== 200);
  const moved = results.filter((r) => r.status === 200 && r.via);
  failures += bad.length;
  redirects.push(...moved);
  flakyTotal += results.filter((r) => r.flaky && r.status === 200).length;
  const tested = group.total && group.total !== results.length ? `${results.length} of ${group.total}` : results.length;
  console.log(`${bad.length === 0 ? "OK  " : "FAIL"} ${group.name}: ${tested} tested, ${bad.length} failed, ${moved.length} redirected`);
  for (const r of bad.slice(0, 25)) console.log(`       ${r.status} ${r.path}${r.via ? ` (via ${r.via})` : ""}`);
  if (bad.length > 25) console.log(`       ...and ${bad.length - 25} more`);
}

if (redirects.length) {
  console.log(`\nRedirected (final page answers 200):`);
  for (const r of redirects.slice(0, 40)) console.log(`  ${r.path} -> ${r.via}`);
  if (redirects.length > 40) console.log(`  ...and ${redirects.length - 40} more`);
}

/* ---------- 3. Compare SEO tags on a sample ---------- */

const decode = (s) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_m, c) => String.fromCodePoint(Number(c)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, c) => String.fromCodePoint(parseInt(c, 16)))
    .replace(/\s+/g, " ")
    .trim();
const pick = (html, re) => decode((html.match(re) ?? [])[1] ?? "");
const attr = (html, tagRe) => {
  const tag = (html.match(tagRe) ?? [])[0] ?? "";
  return decode((tag.match(/(?:content|href)="([^"]*)"/i) ?? [])[1] ?? "");
};
const seoOf = (html) => ({
  title: pick(html, /<title[^>]*>([^<]*)<\/title>/i),
  description: attr(html, /<meta[^>]+name="description"[^>]*>/i),
  canonical: attr(html, /<link[^>]+rel="canonical"[^>]*>/i).replace(/^https?:\/\/[^/]+/, ""),
  h1: decode(((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ?? [])[1] ?? "").replace(/<[^>]+>/g, "")),
});

const seoPaths = sample(
  groups.filter((g) => /^(post|page|category)-sitemap/.test(g.name)).flatMap((g) => sample(g.paths, 12)),
  SEO,
);
const ignored = new Set(String(args.ignore ?? "").split(","));
const diffs = Object.fromEntries(
  ["title", "description", "canonical", "h1"].filter((k) => !ignored.has(k)).map((k) => [k, 0]),
);
const examples = [];
await pool(seoPaths, async (path) => {
  const [live, next] = await Promise.all([get(SOURCE + path), get(TARGET + path)]);
  if (live.status !== 200 || next.status !== 200) return;
  const a = seoOf(live.text);
  const b = seoOf(next.text);
  for (const key of Object.keys(diffs)) {
    if (a[key] !== b[key]) {
      diffs[key]++;
      if (examples.length < 12) examples.push(`  ${key} ${path}\n     live: ${a[key].slice(0, 110)}\n     new:  ${b[key].slice(0, 110)}`);
    }
  }
});
console.log(`\nSEO tags compared on ${seoPaths.length} pages. Differences: ` + Object.entries(diffs).map(([k, v]) => `${k} ${v}`).join(", "));
if (examples.length) console.log(examples.join("\n"));

if (flakyTotal) {
  console.log(`\n${flakyTotal} URLs answered 5xx at first and 200 on retry (backend slow, not a missing route).`);
}
console.log(failures === 0 ? "\nRESULT: no broken URLs" : `\nRESULT: ${failures} broken URLs`);
process.exit(failures === 0 ? 0 : 1);
