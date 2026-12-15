# House Hunter: before we go live

Running list. Tick items off as they are done. Run `npm run prelaunch` for the automatic part.
Anything marked **ASK** is something Claude should raise with Sid again before launch.

## BLOCKER before go-live: real data in "Homes for sale in your area"
- [ ] The home page section "Homes for sale in your area" currently shows Wake County SOLD records (dev only, site is noindex). Before launch, connect the Spark/Doorify MLS feed so it shows real active listings with broker attribution and the IDX disclaimer. Do not launch with sold homes under a "for sale" heading. Check the "Trending" wording against real view and save data at the same time.

## Paid "3 opinions of value for $100" (NOT built, needs BIC and attorney first)
- [ ] The "What is your home worth?" page at `/tools/sold-comps/` shows the median price from recent sales plus a DRAFT "3 opinions of value for $100" section. The price is a placeholder and no payment is taken; the button sends a free request. Remove the draft banner only after approval. Do not take payment or advertise the price publicly until approved.
- [ ] Checkout is a STUB at `/checkout/opinions/` (no payment fields, a disabled "Pay $100" button, placeholder terms). Before launch: pick a hosted payment provider (hosted checkout only, never card fields on our pages), decide the merchant of record, receipts, refund and no-show policy, terms wording, sales tax, and how a paid order is stored and matched to three agents. It is blocked from search in `robots.txt`.
- [ ] Questions for the BIC and an NC real estate attorney: who is paid and by whom (agents at other brokerages, Choice Residential, or the lead-sale company); whether a non-licensed company can collect a fee for matching a consumer with licensees (NC bars paying unlicensed people for referrals; see `COMPLIANCE.md` items 6 and 13); NC rules on a broker charging for a CMA or broker price opinion and the required wording; whether the agents may charge at all or must do it free to win the listing; refunds, no-shows and what the consumer receives; sales tax; how the agents are chosen and rotated (no steering); consent and the NCREC brochure at the point of matching.

## Email (don't forget this one)
- [ ] **ASK: choose and buy the email domain.** Placeholder: `emailDomain` in `src/data/site.json` (currently unset).
- [ ] Create the Resend account and verify the domain (add its DNS records in Cloudflare).
- [ ] Add `RESEND_API_KEY` (Secret), `EMAIL_FROM` and `LEAD_NOTIFY_EMAIL` in Cloudflare Variables and Secrets.
- [ ] Run `migrations/0005_email.sql` in the D1 console (done only when Sid confirms).
- [ ] Send a real test: sign up, confirm the email arrives, use "Forgot password", submit a lead and get the alert.
- [ ] Check emails do not land in spam (SPF, DKIM and DMARC records set up with the domain).

## Database (D1 console, run once each)
- [x] `schema.sql` base tables
- [x] `migrations/0002_add_lead_details.sql`
- [x] `migrations/0003_accounts.sql`
- [ ] `migrations/0004_listing_stats.sql` (listing views and saves)
- [ ] `migrations/0009_listing_events.sql` (24-hour views and saves for the home page "Trending homes" section; without it the section keeps its plain heading)
- [ ] `migrations/0005_email.sql`
- [x] `migrations/0006_chat_usage.sql` (AI helper daily caps and rate limits)

## AI helper
- [ ] Add `ANTHROPIC_API_KEY` (Secret) in Cloudflare; set a monthly spending limit in the Anthropic console.
- [ ] Broker/attorney read the assistant's rules in `worker/chat.js` (fair housing, no legal or financial advice).
- [ ] Add the AI helper and "conversations are not stored" to the Privacy page.
- [ ] Test it with real questions on a phone; confirm it never invents homes or quotes rates.
- [ ] Switch it to real listings when the MLS feed replaces the sample homes (`search_homes` in `worker/chat.js`).

## Findable by AI assistants (so ChatGPT, Claude, Perplexity and Google AI can read and cite the site)
- [x] Structured data (schema.org): site and organization on every page, guide steps as articles citing their official sources, the guides as how-tos, the glossary as defined terms, breadcrumbs, and real MLS listings (once the feed is on).
- [x] `llms.txt` generated from the guides, tools and towns (`src/pages/llms.txt.ts`).
- [x] `robots.txt` generated from `indexable` in `site.json` (`src/pages/robots.txt.ts`). Launch = set `indexable` to true. It allows search and AI-answer crawlers and lists the model-training crawlers separately so you can opt out.
- [x] Canonical URLs and sitemap exist. They will point at the final domain once `SITE_URL` is set.
- [ ] Decide whether to allow AI model-training crawlers (GPTBot, ClaudeBot, Google-Extended, CCBot, Applebot-Extended). Currently allowed. Change in `src/pages/robots.txt.ts`.
- [ ] Add `/homes/` listing pages to the sitemap when the MLS feed is on (see the filter in `astro.config.mjs`).
- [ ] Check the pages in Google's Rich Results Test after launch.
- [ ] Later: a public AI-readable data feed or MCP endpoint (listings, market stats, cost estimates).

## Legal and compliance (needs broker and an NC real estate attorney)
- [ ] **ASK:** Broker-in-charge approval for the site and for taking leads.
- [ ] Attorney review of all three consent wordings in `src/lib/consent.js` (default, sharing, financing), including the phone and text (automated dialing) language and whether the sharing form names who gets the information.
- [ ] Attorney review of the "Find a Local Realtor" consent (shares info with independent agents).
- [ ] Attorney review of the Financing form consent ("mortgage lenders it works with").
- [ ] Decide the lead-sale structure (flat fee vs referral fee) before any agent is charged. NC and RESPA rules apply.
- [ ] No money or anything of value for lender referrals until the structure is approved (RESPA).
- [ ] Review and finalize Privacy, Terms and Fair Housing pages. Add account data (email, saved homes, sessions) to Privacy.
- [ ] Review `/how-we-work/` so it matches the real compensation arrangements.
- [ ] Review the Learn guides (esp. agent compensation and NC earnest money wording).
- [ ] Add the required brokerage name, license numbers and disclosures to the footer.

## Listings and content
- [ ] **ASK:** Start the MLS / IDX feed approval with Choice Residential (can take weeks).
- [ ] Geocode the Wake County records so the map works (or wait for the MLS feed): run `python3 scripts/geocode_records.py` on your own computer (needs internet; untested against the live Census service), check a few pins, then commit the result.
- [ ] Replace the Wake County sold records with the MLS feed (dataset `mls`).
- [ ] (Done for now) Real sold records from Wake County are showing, labeled as sold and not for sale.
- [ ] Replace sample listings with the feed. Update `worker/stats.js` to accept real listing IDs.
- [ ] Add the MLS name and required IDX disclaimer (`mlsName`, `idxDisclaimer`).
- [ ] Turn off `showSampleListings`.
- [ ] Show MLS days on market separately from "days on House Hunter".
- [x] Town pages show real population (NC OSBM: April 2020 base and July 2025 estimate) and recent Wake County sale numbers, with sources. No invented content.
- [ ] Write the "Local take" for each town and neighborhood in `src/data/towns.json` (`localTake`; blank line between paragraphs). Neighborhood pages with no local take are `noindex` and left out of the sitemap, so thin pages never reach Google. Writing one makes the page public automatically. Describe homes, location and amenities, not the people who live there (fair housing). Facts such as schools, HOA dues and builders must be checked against official sources or the MLS before they go in.
- [ ] Check the seeded neighborhood names (Preston, Lochmere, Amberly, Carpenter, Downtown Apex, Seagroves Farm, Weybridge, North Hills, Five Points, Oakwood, Brier Creek) are the ones you want, and that each is in the town listed.
- [ ] Neighborhood-level prices need the MLS subdivision field (the importer already keeps it). Add neighborhood stats once the feed is on.
- [x] Market report pages show real medians (price, price per sq ft, sale vs. assessed value) from the Wake County sold records, labeled as a recent sample. Days on market, inventory and months of supply wait for the MLS feed; check Doorify's rules on publishing statistics first.
- [ ] Production map tiles (set `PUBLIC_MAP_TILES`); OpenStreetMap's free tiles are not for production traffic.
- [ ] Real school-zone data for the school lookup.

## Site settings
- [ ] Fill in every `FILL IN` in `src/data/site.json` (agent name, license numbers, email, etc.).
- [ ] Confirm the phone number (currently THC's number).
- [ ] Buy and connect the production domain; set `SITE_URL` to it.
- [ ] Confirm the Worker name in `wrangler.toml` matches the Cloudflare project.
- [ ] Set up Turnstile (bot protection): `PUBLIC_TURNSTILE_SITEKEY` build variable and `TURNSTILE_SECRET` secret.
- [ ] Add rate limiting on sign-in (Cloudflare rate limiting rule or Turnstile).
- [ ] Optional: `CRM_WEBHOOK_URL` if leads should also go to a CRM.

## Launch day
- [ ] Set `indexable: true` in `src/data/site.json` (robots.txt updates itself).
- [ ] Re-run `npm run prelaunch` and make sure nothing is open.
- [ ] Test on a phone: search, save, sign up, find-a-realtor, financing, for-agents.
- [ ] Submit the sitemap in Google Search Console.

## Later (not blockers)
- [ ] More AI: AI-readable data feed / MCP endpoint, AI tools for realtors (AI findability is in the pre-launch list above).
- [ ] Agent accounts and a lead dashboard.
- [ ] Agent-facing lead marketplace (only after legal sign-off).
- [ ] Bank/lender partnership (the bank owner): needs attorney review first.
- [ ] Remove the temporary sample house photos before launch: set USE_SAMPLE_PHOTOS to false in src/lib/homeArt.js and delete public/img/sample-*.webp. Use real MLS photos only.

## Buy in NC and Sell in NC guides (src/data/pathways.js)
- [ ] Have the broker-in-charge and an NC real estate attorney review every step page and the glossary before launch.
- [ ] Re-check every source link and the "Last reviewed" date (REVIEWED in src/data/pathways.js).
- [ ] The NC Real Estate Commission proposed new agency rules (58A .0205, .0206, .0207; effective date October 1, 2026 in the draft). I could not confirm they were adopted. Check the current rules and update the "Choosing an agent" pages.
- [ ] Confirm current NC Home Advantage limits at NCHomeAdvantage.com (the guide cites the June 2025 announcement: $152,000 income, $495,000 price, $15,000 down payment help, 640 credit score).
- [ ] The "Offer to Purchase and Contract" is described only in general terms. Confirm wording against the current standard form.
- [x] Added Wake County property tax and the 2027 revaluation to "After you move in" (rate and dates from wake.gov, Dec 2026). Re-check after the January 2027 bill due date and the spring 2027 rate decisions. Town (Cary, Apex, Raleigh) tax rates were not found on the county page; add them from each town's budget page.
- [ ] Lenders and attorneys: decided not to list names until your BIC approves how recommendations are made (RESPA and referral rules). Until then the guides explain how to compare them.

## MLS feed (Spark API / Doorify MLS)
The importer is built and tested against a mock RESO feed only. It has never touched the real feed.
- [ ] Register at sparkplatform.com/register/developers, then request an IDX key in the Spark Datamart ("Purchase with approval"). Your BIC approves by email. Questions: Doorify Data Distribution, 919-654-5419 option 3, datafeeds@DoorifyMLS.com.
- [ ] Run `SPARK_ACCESS_TOKEN=... npm run import:mls` (token lives only in your shell or Cloudflare secrets, never in the repo). Compare the output with a few listings on Doorify and fix any field names in `scripts/lib/reso-map.mjs` that differ (subdivision, HOA, status values, photo category).
- [ ] Set `"dataset": "mls"` in `src/data/site.json` and fill `mlsName` and `idxDisclaimer` with the exact wording Doorify requires.
- [ ] Confirm Doorify's IDX display rules: broker attribution format, refresh frequency, sold-data display, photo limits, and whether the feed may be copied into this site's files. The importer shows the listing office on cards and detail pages and drops withdrawn, expired and address-hidden listings.
- [ ] Refresh: IDX data must stay current. Add a scheduled job (GitHub Action or Cloudflare cron plus deploy hook) that runs the importer and rebuilds the site.
- [ ] Remove the sample-photo notes once real photos flow; listings without photos still fall back to sample photos.

## Flexmls IDX link (stopgap)
- [ ] `idxLiteUrl` in `site.json` links to the MLS-hosted search. Confirm with your BIC and Doorify that linking to it from your site is allowed and that the page carries your brokerage branding.
- [ ] Remove the link (or keep it) once the real feed is connected.

## Footer and Privacy (done in code, needs review)
- [x] Footer hides any value that still says FILL IN, and shows name, NC license, firm license and MLS disclaimer once filled in.
- [x] Privacy page now covers accounts, saved homes, view counts, the AI helper (Anthropic, conversations not stored), Cloudflare, Resend, and sharing with independent agents when you check the consent box.
- [ ] Attorney review of the Privacy page, especially the sharing paragraph, which must match how leads are really sold or passed on, and any NC or federal requirements for a site that texts and calls.
- [ ] Update the Privacy page if you add analytics, ads, a CRM, or change AI vendors.

## Listing refresh and map tiles
- [ ] After Spark is approved: in Cloudflare Builds, set the build command to `npm run build:mls` and add `SPARK_ACCESS_TOKEN` as a build secret. If the pull fails the build fails, so the last good site stays live. (Until then keep the normal `npm run build`.)
- [ ] Create a Cloudflare deploy hook, save it as the GitHub secret `CF_DEPLOY_HOOK`, and set the GitHub variable `MLS_REFRESH_ENABLED` to `true`. The workflow `.github/workflows/refresh-listings.yml` then rebuilds hourly. Ask Doorify how often data must refresh.
- [ ] Map tiles: pick a provider with a production plan (MapTiler, Stadia Maps, Mapbox or similar), then set `PUBLIC_MAP_TILES` (tile URL) and `PUBLIC_MAP_ATTRIBUTION` (the provider's required credit) as build variables. Until then the free OpenStreetMap tiles are fine for testing but not for launch traffic.

## Security and performance review (December 2026)
Done and tested (`npm run test:security` runs 34 checks against a local copy of the Worker and database):
- [x] Rate limits: sign-in (per address and per account), sign-up, password reset, lead forms, listing stats. Stored in D1 using the `chat_usage` table, so `migrations/0006_chat_usage.sql` must be run for them to work. Without it they silently do nothing.
- [x] Cross-site request checks on every form and API that changes data; oversized request bodies refused.
- [x] Listing text from the MLS is escaped everywhere it becomes HTML (cards, map popups, structured data); photo links must be http(s).
- [x] Sessions: HttpOnly, Secure, SameSite cookies; logout and password reset end sessions on the server; unknown-email and wrong-password errors look the same.
- [x] Upgraded Astro 5 to 7 (fixes a critical XSS advisory and the high ones). Four moderate advisories remain in build-time tools only (svgo and css-what); nothing from them ships to visitors.
- [x] Listing data moved out of the browser bundle and the Worker into one built file (`/listings.json`, no descriptions), so thousands of MLS listings will not slow the site down.
- [x] Accessibility scan (axe, WCAG AA) on 9 key pages at desktop and phone size: color contrast fixed; no other violations found.
- [x] Extra security headers; long caching for hashed assets and images.
To do:
- [x] Ran `migrations/0006_chat_usage.sql` (needed for the rate limits). Note: a person who types the wrong password 8 times in 15 minutes is locked out of that account for the rest of the window; that also lets someone annoy a known email address. Turnstile is the better long-term fix.
- [ ] Turnstile on sign-in, sign-up and forms (listed above); the limits here are a backstop.
- [ ] Add a Content-Security-Policy header. Skipped for now because the site uses inline scripts and map tiles; a wrong policy would break pages. Do it after launch hosts (tiles, Turnstile, analytics) are final.
- [ ] Have someone other than the builder (a security-minded developer) look at sign-in and lead handling before real people's data goes in. These checks are automated and not a professional penetration test.
- [ ] Re-run `npm audit` and `npm run test:security` after any dependency change. `schema.sql` and the numbered migrations overlap (running both gives harmless "duplicate column" errors on a fresh database).
- [ ] The test uses a local database. Do not point it at the live site: it creates accounts and trips the limits.

## Second security and speed pass (December 2026)
Done: security headers on every API answer; unexpected errors return a plain "server_error" instead of crashing; a daily cleanup job (cron in `wrangler.toml`) removes expired sessions, email tokens and rate-limit counters; password-reset and email-confirm pages hide their link from other sites and stay out of search; lead form rejects non-object bodies. `npm run test:security` now has 37 checks, all passing. Page weight (uncompressed, local): home about 300 KB, buy guide pages about 190 KB, search about 550 KB including the map; Cloudflare compresses these to roughly a quarter.
Known and accepted for now (worth a professional look before launch):
- [x] Consent wording is now stored by the server, not taken from the browser: `src/lib/consent.js` holds the wording for each form type (default, sharing with independent agents, financing) and a version number (`v1`). Each consent record starts with `[v1 sharing]` etc. If a browser claims it showed different text, that is saved too after `BROWSER SHOWED DIFFERENT TEXT`. When a lawyer changes any wording, bump `CONSENT_VERSION` so old records still show what was displayed at the time.
- [ ] Passwords use PBKDF2 with 100,000 rounds, the maximum Cloudflare Workers allows. It is acceptable but below current best practice (600,000). Consider a stronger scheme or passkeys later.
- [ ] The session cookie could use the stricter `__Host-` name prefix. Small change; do it before launch so nobody has to sign in twice later.
- [ ] No check against known-breached passwords at sign-up.
- [ ] Sign-up reveals whether an email already has an account (needed for a clear message). The sign-up limit makes bulk checking slow.

## More tools (rent vs buy, recent sales)
- [x] `/tools/sold-comps/`: closest sold homes by size, ZIP and age, from `/listings.json`. Today it uses the Wake County sample (no beds/baths/condition), and says so. Revisit once the MLS feed is on (add beds, baths, and attribution on any MLS rows).
- [ ] Sold-comps output is a rough range, not an opinion of value. Confirm wording with the BIC before launch.
- Closing-cost estimator skipped on purpose: `/tools/cash-to-close/` already covers it.

## Agents directory (`/agents/`, `/agents/<slug>/`)
- Data lives in `src/data/agents.json`. The 3 entries are SAMPLES (`"sample": true`): replace them with real agents before launch. Samples are left out of the sitemap and get no structured data.
- `"featured": true` shows the "Sponsored" label and the paid-advertising notice. Only the real fee structure should back that label.
- BIC / NC attorney to approve before launch: the sponsored-placement fee model (flat advertising fee, never per lead or per closing), the "we check the license" claim (check each license on the NC Real Estate Commission site first), and the "ask for an introduction" form, which sends consent wording for sharing with independent agents.
- The profile form saves the agent's name with the lead (`intent: agent-profile`). Nothing routes it to that agent automatically yet.
- Agents must show their own brokerage name. Get each agent's written OK for their photo, bio and license number.

## Agent login and lead dashboard (`/agent/`)
- [ ] Run `migrations/0007_agents.sql` in the D1 console (adds `agent_accounts` and the lead assignment columns).
- [ ] Create your own account on the site, then make yourself admin: `UPDATE users SET role = 'admin' WHERE email = 'you@example.com';`
- How it works: an agent creates an account, applies at `/agent/` (brokerage + license), and you approve or reject it there after checking the license on the NC Real Estate Commission site. Approved agents see only leads assigned to them and can set a status and private notes.
- Leads are assigned by you in the dashboard, or automatically when someone uses the "ask for an introduction" form on an approved agent's profile (the agent account must be linked to that profile when you approve it).
- A lead can only go to an independent agent if the person checked the "sharing" consent. The server enforces this; "default" and "financing" consent leads stay with you.
- Agents get an email that says a lead was assigned, with no personal details in it. Needs the Resend settings.
- NO payment, billing or lead pricing is built. Do not charge for leads until the BIC and an NC attorney approve the structure (see the lead-sale notes above).
- BIC and attorney review: the agent terms (what agents agree to when approved: prompt follow-up, TCPA and DNC compliance, no sharing of lead data, license kept active), and how long agents may keep a lead's data.
- Tests: `npm run test:agents` against a fresh local database (see the top of `scripts/agent-test.mjs`). 44 checks pass.
- Not built yet: agent profile editing by the agent, lead export, a way to remove an agent's access to old leads, and reminders for leads nobody has contacted.

## Languages (translation and agents who speak your language)
- Phase 1 (built): a globe language picker in the header and footer. English readers load nothing from Google. When someone picks a language, the browser loads Google Website Translator and shows a notice that the translation is automatic and English is the official version. Languages: Spanish, Chinese (Simplified), Hindi, Telugu, Korean, Vietnamese, Arabic, French, Portuguese, Russian.
- NOT tested against the real Google service (this workspace can't reach it). After deploy, open the live site, pick Spanish and check the page translates, the notice shows, and "Show English" returns to normal.
- Consent wording is marked do-not-translate so what people see is exactly what we store. Have the attorney decide whether to provide approved Spanish (and other) consent wording. Until then, consent stays English.
- If a Content-Security-Policy is added later, allow translate.google.com, translate.googleapis.com, www.gstatic.com and fonts.gstatic.com.
- Privacy page now says the page text goes to Google when a language is picked. Attorney to review.
- Agents: each profile lists the languages the agent speaks (`languages` in `src/data/agents.json`). The agents page has a "Speaks" filter (and links like `/agents/?lang=Spanish&town=cary-nc`). Languages are self-reported and not tested; the page says so.
- Find-a-realtor form now asks for a preferred language. The admin dashboard shows it on the lead and puts agents who speak it first in the assign list (marked with a star).
- Fair housing: language matching is only done when the person asks for it. Never steer people by guessing their language or background.
- Phase 2 (later): properly translated and reviewed Spanish pages for the main pages and guides (better quality and better for Google search than machine translation). Then Chinese and Hindi/Telugu if there is demand.
- The AI helper now answers in the language the person writes in.
- Add a "Languages you speak" field to the agent application, so admin can verify against the profile.

## Legal and compliance (must finish before launch)
- [ ] BIC at Choice Residential signs off on the "House Hunter" marketing name and on firm-name prominence. NCREC's "no click" rule may require the firm name near the top of each page, not only the footer. (Header change needs screenshots first.)
- [ ] NC real estate attorney reviews: lead-sale company, sponsored placement fees, agent terms, consent wording (TCPA/Do Not Call), terms of use, privacy page, fair housing page, accessibility page, guides.
- [ ] Decide consent record retention (4+ years suggested).
- [ ] Write a breach-response plan (G.S. 75-65: notify affected people and the NC Attorney General).
- [ ] Confirm Wake County data terms and Doorify/MLS display rules.
- [ ] Set an agent profile review policy (no protected-class language).
- [ ] Fill every `FILL IN` value in `src/data/site.json` and the security contact in `public/.well-known/security.txt`.
- [ ] Run migration `0008_agent_terms.sql`.
- [ ] Optional: Equal Housing Opportunity logo.
- [ ] Run `npm run build && npm run test:compliance` before every launch.

## Search filters
- [ ] The More filters panel hides any filter the loaded homes have no data for. After the Spark feed is connected, open the panel and confirm each filter appears and gives sensible counts.
- [ ] Open house filter needs the MLS open-house data (not mapped yet). Confirm with Doorify/Spark.
- [ ] Ask the BIC to approve the "55+ community" filter wording (housing for older persons is a fair-housing exemption with its own rules). No school, crime or "family-friendly" filters, by design.

## Agent vetting claims (home page and /how-we-choose-agents/)
- [ ] Decide the real vetting criteria with the BIC and an NC real estate attorney, and actually perform each check (license and discipline lookup on NCREC, experience, screening call, signed agent terms). Keep a written record for each agent.
- [ ] Until that is true, remove or soften "agents we choose with care" on the home page and the "Agents chosen with care" tile, and keep the draft banner on /how-we-choose-agents/.
- [ ] Keep sponsored placement separate from vetting. Payment must never change a vetting result.

## Copy and word-smithing overhaul (not started, decided to wait)
- [ ] Do a full copy overhaul with the strongest writing model (Claude Opus 5.5 or Fable 5.2), in batches: home page and the 10 steps first, then guides, tools, towns and agent pages.
- [ ] Before starting, pick the voice (for example plain, warm, no hype, no jargon) and the scope (headlines and buttons only, or full pages).
- [ ] Guardrails for every rewrite: keep fair housing wording, disclaimers and draft banners; no "agents we vet" claim until the BIC confirms the real checklist; no "best", "guaranteed" or steering language; keep MLS/IDX attribution.
- [ ] Show screenshots and get approval for each batch before committing.

## Home page lead form (language matching)
- [ ] The home page "Tell us what you are looking for" form now asks for a preferred language and uses the "sharing" consent wording (info may go to independent agents), the same as /find-a-realtor/. Attorney to confirm that wording fits, and that the "we will look for an agent who speaks it" promise is okay.
- [ ] Only say a language is matched when a listed agent really speaks it. Languages are self-reported (see Languages section). Never guess a person's language or background.
- [ ] Every form that connects someone with an agent now shares one layout and the same questions (I want to, Area, Preferred language) and the "sharing" consent wording: home page, find-a-realtor, agent profiles, guide questions, listing and sold-home inquiries, town and neighborhood pages. Attorney to confirm the wording fits all of them (the tour request and guide-question forms used the "default" wording before). Alert and signup forms (financing, home value, new construction, school lookup, for-agents) are unchanged.

## Later: more states (design note, not started)
Goal: when we expand beyond NC, visitors choose their state, and the guides, tools, forms and legal text follow that state's rules. Rules and common practice differ a lot by state, so nothing NC-specific should be shown to a visitor in another state.
- [ ] State selector (header or first visit, remembered), and a state in the URL (for example `/nc/`, `/sc/`) so each state's pages are separate and findable. Keep it simple: a visitor picks a state once.
- [ ] Move NC-only content into per-state data (today it is spread through `src/data/pathways.js`, the guides, tools, consent wording, `site.json` and the legal pages). Each state gets its own: buy and sell steps, glossary terms, closing practice (attorney state vs title or escrow company state), earnest money and due diligence rules, seller disclosure forms, agency disclosure form, transfer taxes and typical closing costs, property tax assumptions in the calculators, and recording fees.
- [ ] Per-state tool defaults: tax rate, insurance, transfer and recording taxes, who pays what. Never reuse NC numbers for another state.
- [ ] Per-state legal review before a state goes live: the real estate commission's advertising and licensing rules, brokerage name and license display, required disclosures, fair housing (many states add protected classes beyond the federal list), state privacy and consumer laws, and text and call consent rules (some states have their own telemarketing laws). Each state needs its own broker-in-charge and attorney sign-off. I am not a lawyer.
- [ ] Licensing: the operator and brokerage must be licensed in each state we advertise or take leads in. Check each state's rules on out-of-state licensees, referral fees between brokerages, and lead sales before launching or selling leads there.
- [ ] Agents: the agents directory, vetting checks (license lookup with that state's commission), languages and lead routing all become per-state.
- [ ] Data: a separate MLS or public-records source per state or region, with its own display and attribution rules.
- [ ] The compliance scan (`npm run test:compliance`) should check each state's pages for that state's required wording.
- [ ] Order of work: build the selector and per-state data structure with NC as the only state first, so adding a state is data plus a legal review, not a rewrite.
