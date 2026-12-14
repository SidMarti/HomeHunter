# House Hunter

Hyperlocal home-search and lead-generation site for Cary, Apex and Raleigh, NC. Brokerage: Choice Residential.
Astro (static) on Cloudflare Pages, with a Pages Function and D1 for lead capture.
The look and feel reuses the Triangle Hardscape Company site's design system (`public/styles.css`, `public/script.js`, header, footer and mobile menu), with House Hunter additions in `public/hh.css`.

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

## Deploy to Cloudflare (Workers with static assets)

This repo deploys the same way as the THC site: Cloudflare Workers Builds runs the build, then `npx wrangler deploy` publishes `dist` as static assets. A small Worker (`worker/`) handles only `/api/lead`.

1. Create the D1 database (`househunt`), run `schema.sql` in its Console, and keep its ID in `wrangler.toml` (already set).
2. In Cloudflare: Workers & Pages > Create > Import a repository > `HomeHunter`, branch `main`.
3. Build command `npm run build`, deploy command `npx wrangler deploy`.
4. Variables: `NODE_VERSION` = `22` and `SITE_URL` = your final address (for example `https://homehunter.<your-subdomain>.workers.dev`).
5. The `name` in `wrangler.toml` must match the Worker name in your Cloudflare project.
6. Optional: `TURNSTILE_SECRET` (secret), `PUBLIC_TURNSTILE_SITEKEY` (build variable) and `CRM_WEBHOOK_URL`.

## Sample homes and the MLS feed

The search, home detail and saved-homes pages currently use made-up sample homes (`src/data/listings.sample.json`, flagged `demo: true`) and drawn placeholder pictures, so the design can be reviewed before an MLS feed exists. They are not real listings and must not be shown to the public as if they were.

When the feed is approved:
1. Replace the sample data with feed data in the same shape (id, address, town, neighborhood, price, beds, baths, sqft, lat/lng and so on) and swap the placeholder art for the feed's photos.
2. Set `showSampleListings` to `false` in `src/data/site.json`.
3. Add the MLS attribution and IDX disclaimer the MLS requires on cards and on the detail page.
4. Remove the sitemap filter in `astro.config.mjs` so listing pages can be indexed.

The map uses OpenStreetMap tiles, which is fine for review but not for production traffic. Set `PUBLIC_MAP_TILES` to a tile provider's URL template (MapTiler, Stadia or Protomaps) before launch.

Saved homes are stored in the visitor's own browser only.

## What is not built yet

- MLS/IDX feed sync, listing pages and search (needs approved feed access).
- School lookup (needs county GIS boundary data).
- Market report numbers (generated from the MLS feed).
- Real neighborhood, town and new-construction content.

## Lead consent

Every form requires an unchecked-by-default consent checkbox. The exact wording shown, timestamp, page URL, IP and user agent are stored in the `consents` table for each lead.

## Find a Local Realtor / selling leads

- `/find-a-realtor/` collects buy/sell leads (`intent = realtor-match`) with extra answers stored in `leads.details`.
- Its consent text says the info may be shared with independent agents and brokerages. **Have an NC real estate attorney review this wording before launch.** Leads collected under the standard consent (all other forms) are only for Choice Residential and its agents; do not sell or share those.
- Existing D1 databases need one migration, run once in the D1 console: `migrations/0002_add_lead_details.sql`. Until then leads still save, just without the extra answers.
- Before selling any leads: get written approval from your broker-in-charge, and confirm the structure with an attorney (NC restricts referral fees to unlicensed parties, and RESPA anti-kickback applies).

## Learn hub and honesty pages

- Guides live in `src/data/guides.json` (add an entry and it gets a page at `/learn/<slug>/`). Edit them to match what you tell clients; have your broker review the compensation and NC contract wording.
- `/how-we-work/` states who runs the site and how it is paid. Make it match your real arrangement before launch.

## Accounts

- Email + password sign-up at `/account/signup/`, sign-in at `/account/signin/`, profile at `/account/`. Sessions are server-side in D1 (HttpOnly cookie, 30 days). Saved homes sync to the account when signed in.
- Run `migrations/0003_accounts.sql` once in the D1 console (tables: users, sessions, saved_homes).
- **Not built yet:** password reset and email verification (both need an email provider such as Resend), login rate limiting (add Cloudflare rate limiting or Turnstile on the sign-in form), and agent accounts.
- Update `/privacy/` to cover account data before launch.

## Financing page

- `/financing/` has loan-type overviews, lender-shopping tips and a "talk to a lender" form (`intent = financing`) with its own consent wording naming "mortgage lenders it works with".
- **Before launch:** have an attorney review that consent and any lender partnership. Lender referral payments are restricted under RESPA, so do not take or give anything of value for referrals until the structure is approved. Update the page to name the partner lender once there is one.

## Listing activity (days on House Hunter, views, saves)

- Shown on each home page. These are real first-party counts from `listing_stats` (run `migrations/0004_listing_stats.sql` once in D1). Nothing is padded or faked; a new site starts at zero.
- A browser counts as one view per home per day; known bots are ignored. Saves count anyone who saves a home, signed in or not.
- `worker/stats.js` only accepts IDs from the sample listings. When the MLS feed goes live, load the real listing IDs there.
- "Days on House Hunter" is not the MLS "days on market". Keep the MLS days-on-market from the feed shown separately, and label both clearly.

## Email (Resend)

Used for password reset, email confirmation and new-lead alerts.

1. Create a free account at resend.com and add your sending domain (add the DNS records it shows you in Cloudflare).
2. Create an API key.
3. In Cloudflare, Workers > homehunter > Settings > Variables and Secrets, add:
   - `RESEND_API_KEY` (type: Secret) = your key
   - `EMAIL_FROM` (type: Text) = `House Hunter <hello@yourdomain.com>` (must be on the verified domain)
   - `LEAD_NOTIFY_EMAIL` (type: Text, optional) = where you want new-lead alerts
4. Run `migrations/0005_email.sql` once in the D1 console (adds email confirmation and reset tokens).

Until these are set, "Forgot password" says email is not set up, and nothing is sent. Everything else keeps working.

## Before launch

Keep `LAUNCH_CHECKLIST.md` up to date and run `npm run prelaunch` to list what is still open.

## AI helper (chat)

- A "Need help?" button on every page opens a simple chat. Big starter buttons (Find a home, What will it cost, Sell my home, Financing, Talk to a real agent) work even if the AI is off; they become plain links.
- The AI is Claude, called from `worker/chat.js`. It can search the sample homes, estimate a monthly payment and estimate a seller's net, and it links to pages on this site only. It does not collect personal details and does not store conversations.
- Turn it on: in Cloudflare Workers > homehunter > Settings > Variables and Secrets add `ANTHROPIC_API_KEY` (Secret) from console.anthropic.com. Optional: `CHAT_MODEL` (default `claude-haiku-5-5`), `CHAT_PER_PERSON_DAILY` (default 40 messages), `CHAT_DAILY_LIMIT` (default 1000 messages for the whole site).
- Run `migrations/0006_chat_usage.sql` once in D1 (daily message counts only, for the cost caps).
- Set a monthly spending limit on the Anthropic account so a surprise can never get expensive.
- The assistant's rules (fair housing, no legal/financial advice, no invented listings) live in the `SYSTEM` prompt in `worker/chat.js`. Have your broker or attorney read it before launch.

## Real local data (Wake County recent sales)

- The site currently shows **recently sold homes from Wake County public records** (`dataset: "records"` in `src/data/site.json`). They are labeled "Sold" and "not for sale". Photos are illustrations. There are no beds or baths or map pins, because the county file does not include them.
- Refresh: download `Qualified_Sales_Past_24Months.xlsx` from https://services.wake.gov/realdata_extracts/ then run `python3 scripts/import_wake_sales.py path/to/file.xlsx 60` (needs `pip install openpyxl`). It writes `src/data/listings.records.json` (60 most recent sales each for Cary, Apex and Raleigh, one per parcel). No owner names are in the file or the output.
- To go back to the demo homes, set `"dataset": "sample"`. When the MLS feed is ready, add an `mls` dataset in `src/data/listings.js` and set `"dataset": "mls"`.
- Map pins need coordinates. Geocode the addresses (for example with the US Census geocoder) and fill `lat`/`lng`; the map turns on by itself once any home has coordinates.

## UI refresh notes

- Home hero, desktop dropdown menus (Search Homes, Financing, Home Value) and a mobile bottom bar (Search, Saved, Learn, Agent, Account). Menus are defined in `src/components/Header.astro`.
- Search shows 24 homes at a time with a "Show more" button.
- The hero uses a built-in skyline graphic. To use a real Triangle photo later, add it as `public/hero.jpg` and tell Claude to switch the hero to it (use a photo you own or have a license for).
- Footer shows the Equal Housing notice and the agent/brokerage license line once the `FILL IN` values in `site.json` are filled.
