# Sites frontend (headless WordPress + Next.js)

One Next.js app that serves many WordPress sites. Each site is a config file
in `sites/`. WordPress stays the CMS; visitors only ever reach this app,
behind the Cloudflare cache.

## Run locally

```bash
cp .env.example .env.local
npm install
npm run dev          # http://localhost:3000 shows DEFAULT_SITE
```

Production: `npm run build`, then `node .next/standalone/server.js`
(copy `.next/static` to `.next/standalone/.next/static` first; a Dockerfile comes with the hosting step).

## How it works

| Piece | File | What it does |
|---|---|---|
| Hostname to site | `proxy.ts` | Rewrites `cityquest.lt/x/` to `/cityquest/x/` and adds `Cache-Tag: site-cityquest` |
| Site config | `sites/<id>.ts` | WordPress URL, domains, menu, texts, design tokens, layout variants |
| WordPress client | `lib/wp.ts` | REST API calls, cached and tagged per site and per article |
| HTML cleaning | `lib/content.ts` | Sanitises article HTML, makes internal links relative |
| Pages | `app/[site]/page.tsx`, `app/[site]/[...path]/page.tsx` | Home, and one catch-all route for every other WordPress URL |
| URL rules | `lib/routes.ts` | Maps each WordPress URL shape (post, page, category, tag, author, pagination, removed sections) to content or a permanent redirect |
| Sitemaps and feeds | `app/api/wp-passthrough/` | Re-serves Yoast sitemaps and RSS feeds from WordPress under the public domain |
| URL checker | `scripts/check-urls.mjs` | Tests the live sitemap against the new site; run before every launch |
| Publish hook | `app/api/revalidate/route.ts` | Refreshes Next.js cache and purges Cloudflare |
| WordPress plugin | `wordpress-plugin/headless-revalidate/` | Calls the publish hook on save |

Pages are ISR: Next.js sends `Cache-Control: s-maxage=300, stale-while-revalidate=...`,
so Cloudflare can cache the HTML once a Cache Rule makes HTML eligible.

## Design per site

Two levels, both in the site config, no new code needed:

1. **Tokens** (`theme`): colours, fonts, font sizes, radius, container width. They become CSS variables.
2. **Layout variants** (`layout`): `header` (inline, centered), `home` (grid, featured),
   `card` (bordered, flat, overlay), `columns` (2 to 4), `article` (narrow, wide).

For something truly custom, add a new variant value and style it in `app/globals.css`
under `body[data-...="new-variant"]`.

## Add a site

1. Copy `sites/cityquest.ts` to `sites/<newsite>.ts` and edit it.
2. Register it in `sites/index.ts`.
3. Install the WordPress plugin on that site and set the three constants in `wp-config.php`.
4. Point the domain at the server through Cloudflare.

## Cloudflare setup (test domain)

1. Cache Rule: hostname equals `next.cityquest.lt` and path does not start with `/api/`: "Eligible for cache", respect origin TTL.
2. Do not enable "ignore query string" (the `_rsc` parameter must stay in the cache key).
3. Create an API token with "Cache Purge" permission; set `CLOUDFLARE_API_TOKEN` and `CITYQUEST_CF_ZONE_ID`.

## Before launch: URL check

```bash
node scripts/check-urls.mjs --source https://cityquest.lt --target http://localhost:3000 --posts all
```

It reads every URL from the live sitemap, requests it on the new site, and compares
title, description, canonical and h1 on a sample. Exit code 1 means broken URLs: do not launch.

## Known limits

- Author pages show the latest articles (WordPress blocks author queries) and are noindex
- Shop and events calendar are removed; their URLs redirect (see `redirects` in the site config)
- WordPress admin, login, xmlrpc and REST API paths return 404 on the public site by design
