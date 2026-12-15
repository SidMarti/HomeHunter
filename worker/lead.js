import { sendEmail, leadEmail } from './email.js';
import site from '../src/data/site.json';
import { consentFor, CONSENT_VERSION } from '../src/lib/consent.js';
import { routeProfileLead } from './agent.js';
import { allow, clientIp, sameOrigin, tooMany, bodyTooBig } from './limits.js';
// Lead capture handler for POST /api/lead (called from worker/index.js)
// Bindings/vars (wrangler.toml / dashboard): DB (D1), TURNSTILE_SECRET (secret), CRM_WEBHOOK_URL (optional)

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const clean = (v, max = 300) => String(v ?? '').trim().slice(0, max);

export async function handleLead(ctx) {
  const { request, env } = ctx;
  if (!sameOrigin(request)) return json({ error: 'bad_origin' }, 403);
  if (!(await allow(env, request, 'lead', clientIp(request), 8, 60))) return tooMany();
  if (bodyTooBig(request)) return json({ error: 'too_large' }, 413);
  let data;
  try { data = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }

  if (!data || typeof data !== 'object' || Array.isArray(data)) return json({ error: 'bad_request' }, 400);

  // Honeypot: pretend success so bots move on
  if (clean(data.website)) return json({ ok: true });

  const lead = {
    name: clean(data.name, 120),
    email: clean(data.email, 200).toLowerCase(),
    phone: clean(data.phone, 40),
    address: clean(data.address, 250),
    intent: clean(data.intent, 60) || 'general',
    town: clean(data.town, 60),
    neighborhood: clean(data.neighborhood, 80),
    sourceUrl: clean(data.sourceUrl, 500),
    details: data.details && typeof data.details === 'object' && !Array.isArray(data.details)
      ? JSON.stringify(Object.fromEntries(Object.entries(data.details).slice(0, 10).map(([k, v]) => [clean(k, 40), clean(v, 120)])))
      : '',
  };
  if (!lead.name || !/^\S+@\S+\.\S+$/.test(lead.email) || lead.phone.replace(/\D/g, '').length < 10) {
    return json({ error: 'invalid' }, 400);
  }
  if (data.consent !== true) return json({ error: 'consent_required' }, 400);
  // The wording on record comes from the server, never from the browser. If the browser says it showed
  // something different, that is kept alongside for review.
  const consentKey = clean(data.consentKey, 20) || 'default';
  const serverText = consentFor(consentKey, site);
  if (!serverText) return json({ error: 'invalid' }, 400);
  const shown = clean(data.consentText, 1500);
  const consentText = `[${CONSENT_VERSION} ${consentKey}] ${serverText}` + (shown && shown !== serverText ? ` || BROWSER SHOWED DIFFERENT TEXT: ${shown}` : '');

  // Turnstile verification (only enforced when a secret is configured)
  if (env.TURNSTILE_SECRET) {
    const body = new FormData();
    body.append('secret', env.TURNSTILE_SECRET);
    body.append('response', clean(data.turnstile, 2048));
    const ip = request.headers.get('CF-Connecting-IP');
    if (ip) body.append('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const out = await r.json();
    if (!out.success) return json({ error: 'captcha_failed' }, 400);
  }

  // Never accept a lead we have nowhere to store
  if (!env.DB && !env.CRM_WEBHOOK_URL) return json({ error: 'not_configured' }, 503);

  const now = new Date().toISOString();
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const ua = clean(request.headers.get('User-Agent'), 300);

  if (env.DB) {
    let res;
    try {
      res = await env.DB.prepare(
        `INSERT INTO leads (created_at, name, email, phone, address, intent, town, neighborhood, source_url, details)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(now, lead.name, lead.email, lead.phone, lead.address, lead.intent, lead.town, lead.neighborhood, lead.sourceUrl, lead.details).run();
    } catch (err) {
      // Database not migrated yet (no "details" column): save the lead without it rather than lose it.
      if (!/no such column|has no column/i.test(String(err))) throw err;
      res = await env.DB.prepare(
        `INSERT INTO leads (created_at, name, email, phone, address, intent, town, neighborhood, source_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).bind(now, lead.name, lead.email, lead.phone, lead.address, lead.intent, lead.town, lead.neighborhood, lead.sourceUrl).run();
    }
    const leadId = res.meta?.last_row_id;
    await env.DB.prepare(
      `INSERT INTO consents (lead_id, created_at, consent_text, source_url, ip, user_agent) VALUES (?, ?, ?, ?, ?, ?)`
    ).bind(leadId, now, consentText, lead.sourceUrl, ip, ua).run();
    if (lead.intent === 'agent-profile') {
      let dobj = {};
      try { dobj = lead.details ? JSON.parse(lead.details) : {}; } catch { /* ignore */ }
      await routeProfileLead(env, leadId, dobj, consentKey, (p) => ctx.waitUntil && ctx.waitUntil(p), new URL(request.url).origin);
    }
  }

  if (env.CRM_WEBHOOK_URL) {
    const push = fetch(env.CRM_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ ...lead, createdAt: now, consent: true }),
    }).catch(() => {});
    if (ctx.waitUntil) ctx.waitUntil(push);
  }

  // Email a summary to you (optional): set LEAD_NOTIFY_EMAIL plus the email settings in Cloudflare.
  if (env.LEAD_NOTIFY_EMAIL && ctx.waitUntil) {
    let detailsObj = {};
    try { detailsObj = lead.details ? JSON.parse(lead.details) : {}; } catch { /* ignore */ }
    ctx.waitUntil(sendEmail(env, { to: env.LEAD_NOTIFY_EMAIL, ...leadEmail({ ...lead, detailsObj }) }));
  }

  return json({ ok: true });
}
