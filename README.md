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
| Pages | `app/[site]/...` | Home, article or page by slug, category |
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

## Not in this version yet

- Events calendar pages, homepage city selector and "upcoming festivals" block
- Search, category pagination, sitemap
- Images still load from the WordPress domain
- WooCommerce
