# Compliance rules for House Hunter

Not legal advice. The broker-in-charge (BIC) at Choice Residential and an NC real estate attorney make the final call. Every change, by anyone or any AI session, must follow this file.

## Always
1. **Fair housing.** Never describe, filter, rank, target or steer by race, color, religion, sex (incl. sexual orientation, gender identity), disability, familial status, national origin, or other protected class. No "family-friendly", "safe area", "good schools for...", "exclusive", "up and coming". Point to official sources (school district, NC School Report Cards, police crime maps). No ad targeting by protected class or proxies such as ZIP.
2. **Firm name.** Choice Residential must be shown clearly on every page and ad (NCREC Rule 21 NCAC 58A .0105, "no click" rule). A team or brand name always comes with the firm name. The BIC must approve the "House Hunter" name.
3. **Disclaimers.** Every tool, estimate, guide, market page and listing page carries `<Disclaimer kind="...">` (advice, estimate, data, schools). New pages of those kinds must add one.
4. **Not a lender, not an attorney, not advice.** No promises of approval, value, savings or offer acceptance.
5. **Working with Real Estate Agents.** Link the NCREC brochure wherever people are matched with an agent.
6. **No fees for referrals.** No payment to unlicensed people for referrals. No lender or attorney kickbacks (RESPA). Lead-sale and sponsored-placement structures need BIC and attorney approval first.
7. **Consent.** Wording lives in `src/lib/consent.js` and is stored by the server. Never change wording without bumping `CONSENT_VERSION` and getting attorney review. Keep consent records (retain 4+ years; NC brokers keep records 3 years). Honor STOP and Do Not Call.
8. **Reviews and testimonials.** No fake or invented reviews. Label paid placement. Sample data must be flagged as sample.
9. **MLS/IDX.** Show listing broker attribution and the MLS disclaimer. Follow Doorify display rules once confirmed. Do not display data before approval.
10. **Accessibility.** Target WCAG 2.1 AA. Run an axe scan on new templates. Labels on all fields.
11. **Languages.** Translations are automatic; English is official. Consent text is not machine-translated.
12. **Privacy and security.** Never commit secrets. Read credentials from env or Cloudflare secrets only. Build DOM with `textContent`. Keep the CSP in `public/_headers` working. Keep the `__Host-` session cookie. Breach response: notify affected people and the NC Attorney General (G.S. 75-65) without unreasonable delay.
13. **Agents.** Only approved, licensed agents get leads. Leads go only to independent agents when the consumer agreed to sharing. Agent profiles may not use protected-class language.

## Before every change
- Run `npm run build && npm run test:compliance`. Run `npm run test:security` and `npm run test:agents` against a fresh local database only, never the live site.
- Show screenshots of visible changes to the owner and wait for approval before committing.

## Open items that need a human
See "Legal and compliance" in `LAUNCH_CHECKLIST.md`.
