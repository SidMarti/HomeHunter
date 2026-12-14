# House Hunt

Hyperlocal home-search and lead-generation site for Cary, Apex and Raleigh, NC. Brokerage: Choice Residential.
Astro (static) on Cloudflare Pages, with a Pages Function and D1 for lead capture.
The look and feel reuses the Triangle Hardscape Company site's design system (`public/styles.css`, `public/script.js`, header, footer and mobile menu), with House Hunt additions in `public/hh.css`.

## Run locally

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # outputs ./dist
```

## Before anything goes public

1. Open `src/data/site.json` and fill in every `FILL IN` value: your licensed name, license numbers, phone, email, MLS name and the MLS-required IDX disclaimer. These appear in the footer, which NCREC advertising rules require to identify your brokerage and you.
2. Get your broker-in-charge's sign-off on the site and on any lead-selling plan.
3. Have an attorney review `privacy`, `terms` and `fair-housing` pages (they are templates).
4. Verify the seed neighborhood names in `src/data/towns.json` and write real local content for each. Do not publish a page that still shows the "pending" notes.
5. Set `"indexable": true` in `site.json` and replace `public/robots.txt` only at launch. Until then the site is `noindex`.

## Deploy to Cloudflare Pages

1. Connect this repo in Cloudflare Pages. Build command `npm run build`, output directory `dist`. Set the `SITE_URL` variable to your final URL.
2. Create the database and tables:
   ```bash
   npx wrangler d1 create househunt
   # put the printed database_id into wrangler.toml
   npx wrangler d1 execute househunt --remote --file=./schema.sql
   ```
3. In Pages settings, bind the D1 database as `DB`.
4. Optional: `TURNSTILE_SECRET` (secret) and `PUBLIC_TURNSTILE_SITEKEY` (build variable) to enable spam protection, and `CRM_WEBHOOK_URL` to push leads to your CRM.

## What is not built yet

- MLS/IDX feed sync, listing pages and search (needs approved feed access).
- School lookup (needs county GIS boundary data).
- Market report numbers (generated from the MLS feed).
- Real neighborhood, town and new-construction content.

## Lead consent

Every form requires an unchecked-by-default consent checkbox. The exact wording shown, timestamp, page URL, IP and user agent are stored in the `consents` table for each lead.
