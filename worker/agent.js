// Agent accounts and lead dashboard. All routes are under /api/agent/.
//   agent:  sees and updates only the leads assigned to them (after the admin approves the account)
//   admin:  (users.role = 'admin', set by hand in D1) approves agents and assigns leads
// A lead can only be handed to an independent agent when the person agreed to that on the form ("sharing" consent).
import { getUser } from './auth.js';
import { sendEmail, agentLeadEmail } from './email.js';
import { allow, clientIp, sameOrigin, tooMany, bodyTooBig } from './limits.js';
import agentsData from '../src/data/agents.json';

const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const clean = (v, max) => String(v ?? '').trim().slice(0, max);
export const STATUSES = ['new', 'contacted', 'appointment', 'under_contract', 'closed', 'lost'];
const REAL_SLUGS = new Set(agentsData.filter((a) => !a.sample).map((a) => a.slug));
const SHARING = "[% sharing]%";

async function readJson(request) {
  if (bodyTooBig(request)) return null;
  try { const d = await request.json(); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { return null; }
}

const LEAD_COLS = `l.id, l.created_at, l.name, l.email, l.phone, l.address, l.intent, l.town, l.neighborhood, l.details,
  l.lead_status, l.agent_note, l.assigned_at, l.agent_user_id, l.requested_agent`;

export async function handleAgent({ request, env, path, waitUntil = () => {} }) {
  if (!env.DB) return json({ error: 'not_configured' }, 503);
  const user = await getUser(request, env);
  if (!user) return json({ error: 'unauthorized' }, 401);
  const origin = new URL(request.url).origin;
  const isAdmin = user.role === 'admin';

  try {
    const mine = await env.DB.prepare('SELECT status, brokerage, license, phone, agent_slug FROM agent_accounts WHERE user_id = ?').bind(user.id).first();
    const approved = mine?.status === 'approved';

    if (path === '/api/agent/me' && request.method === 'GET') {
      return json({ role: isAdmin ? 'admin' : 'user', agent: mine || null, name: user.name });
    }
    if (request.method !== 'POST' && request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405);
    if (request.method === 'POST' && !sameOrigin(request)) return json({ error: 'bad_origin' }, 403);

    if (path === '/api/agent/apply' && request.method === 'POST') {
      if (!(await allow(env, request, 'agentapply', String(user.id), 5, 60))) return tooMany();
      if (mine) return json({ error: 'already_applied' }, 409);
      const d = await readJson(request);
      if (!d) return json({ error: 'bad_request' }, 400);
      const brokerage = clean(d.brokerage, 120), license = clean(d.license, 12), phone = clean(d.phone, 40);
      if (!brokerage || !/^[A-Za-z0-9-]{4,12}$/.test(license)) return json({ error: 'invalid' }, 400);
      if (d.terms !== true) return json({ error: 'terms_required' }, 400);
      const now = new Date().toISOString();
      try {
        await env.DB.prepare('INSERT INTO agent_accounts (user_id, status, brokerage, license, phone, created_at, terms_accepted_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .bind(user.id, 'pending', brokerage, license, phone, now, now).run();
      } catch (e) {
        // Column missing: run migrations/0008_agent_terms.sql. Keep working meanwhile.
        if (!/terms_accepted_at/.test(String(e && e.message))) throw e;
        await env.DB.prepare('INSERT INTO agent_accounts (user_id, status, brokerage, license, phone, created_at) VALUES (?, ?, ?, ?, ?, ?)')
          .bind(user.id, 'pending', brokerage, license, phone, now).run();
      }
      if (env.LEAD_NOTIFY_EMAIL) waitUntil(sendEmail(env, { to: env.LEAD_NOTIFY_EMAIL, subject: 'New agent application', text: `${user.name} (${brokerage}, license ${license}) applied. Review it in the agent dashboard.` }));
      return json({ ok: true });
    }

    if (path === '/api/agent/leads' && request.method === 'GET') {
      if (isAdmin) {
        const leads = (await env.DB.prepare(
          `SELECT ${LEAD_COLS}, u.name AS agent_name,
             EXISTS (SELECT 1 FROM consents c WHERE c.lead_id = l.id AND c.consent_text LIKE '${SHARING}') AS can_share
           FROM leads l LEFT JOIN users u ON u.id = l.agent_user_id ORDER BY l.created_at DESC LIMIT 300`
        ).all()).results;
        const agents = (await env.DB.prepare(
          `SELECT a.user_id, u.name, a.brokerage, a.status, a.agent_slug FROM agent_accounts a JOIN users u ON u.id = a.user_id WHERE a.status = 'approved' ORDER BY u.name`
        ).all()).results;
        // Languages come from the public profile this agent account is linked to.
        const withLangs = agents.map(({ agent_slug, ...a }) => ({ ...a, languages: agentsData.find((x) => x.slug === agent_slug)?.languages || [] }));
        return json({ leads, agents: withLangs });
      }
      if (!approved) return json({ error: 'forbidden' }, 403);
      const leads = (await env.DB.prepare(
        `SELECT ${LEAD_COLS} FROM leads l WHERE l.agent_user_id = ? ORDER BY l.created_at DESC LIMIT 300`
      ).bind(user.id).all()).results;
      // Agents never see who else got the lead or the internal assignment fields.
      return json({ leads: leads.map(({ agent_user_id, requested_agent, ...rest }) => rest) });
    }

    if (path === '/api/agent/lead' && request.method === 'POST') {
      if (!isAdmin && !approved) return json({ error: 'forbidden' }, 403);
      if (!(await allow(env, request, 'agentlead', String(user.id), 200, 60))) return tooMany();
      const d = await readJson(request);
      const id = Number(d?.id);
      if (!d || !Number.isInteger(id) || !STATUSES.includes(d.status)) return json({ error: 'invalid' }, 400);
      const note = clean(d.note, 1000);
      const res = isAdmin
        ? await env.DB.prepare('UPDATE leads SET lead_status = ?, agent_note = ? WHERE id = ?').bind(d.status, note, id).run()
        : await env.DB.prepare('UPDATE leads SET lead_status = ?, agent_note = ? WHERE id = ? AND agent_user_id = ?').bind(d.status, note, id, user.id).run();
      if (!res.meta?.changes) return json({ error: 'not_found' }, 404);
      return json({ ok: true });
    }

    // ---- admin only
    if (!path.startsWith('/api/agent/admin/')) return json({ error: 'not_found' }, 404);
    if (!isAdmin) return json({ error: 'forbidden' }, 403);

    if (path === '/api/agent/admin/applications' && request.method === 'GET') {
      const rows = (await env.DB.prepare(
        `SELECT a.user_id, u.name, u.email, a.status, a.brokerage, a.license, a.phone, a.agent_slug, a.created_at
         FROM agent_accounts a JOIN users u ON u.id = a.user_id ORDER BY (a.status = 'pending') DESC, a.created_at DESC LIMIT 200`
      ).all()).results;
      return json({ applications: rows, slugs: [...REAL_SLUGS] });
    }

    if (path === '/api/agent/admin/review' && request.method === 'POST') {
      const d = await readJson(request);
      const uid = Number(d?.userId);
      const status = { approve: 'approved', reject: 'rejected', suspend: 'suspended' }[d?.action];
      if (!d || !Number.isInteger(uid) || !status) return json({ error: 'invalid' }, 400);
      const slug = clean(d.slug, 60);
      if (slug && !REAL_SLUGS.has(slug)) return json({ error: 'unknown_profile' }, 400);
      const res = await env.DB.prepare('UPDATE agent_accounts SET status = ?, agent_slug = ?, reviewed_at = ? WHERE user_id = ?')
        .bind(status, slug || null, new Date().toISOString(), uid).run();
      return res.meta?.changes ? json({ ok: true }) : json({ error: 'not_found' }, 404);
    }

    if (path === '/api/agent/admin/assign' && request.method === 'POST') {
      const d = await readJson(request);
      const leadId = Number(d?.leadId);
      if (!d || !Number.isInteger(leadId)) return json({ error: 'invalid' }, 400);
      if (d.userId === null) {
        await env.DB.prepare('UPDATE leads SET agent_user_id = NULL, assigned_at = NULL WHERE id = ?').bind(leadId).run();
        return json({ ok: true });
      }
      const uid = Number(d.userId);
      if (!Number.isInteger(uid)) return json({ error: 'invalid' }, 400);
      const agent = await env.DB.prepare(`SELECT u.name, u.email FROM agent_accounts a JOIN users u ON u.id = a.user_id WHERE a.user_id = ? AND a.status = 'approved'`).bind(uid).first();
      if (!agent) return json({ error: 'agent_not_approved' }, 400);
      const ok = await env.DB.prepare(`SELECT 1 AS x FROM consents WHERE lead_id = ? AND consent_text LIKE '${SHARING}'`).bind(leadId).first();
      if (!ok) return json({ error: 'no_sharing_consent' }, 400);
      await env.DB.prepare('UPDATE leads SET agent_user_id = ?, assigned_at = ? WHERE id = ?').bind(uid, new Date().toISOString(), leadId).run();
      waitUntil(sendEmail(env, { to: agent.email, ...agentLeadEmail(agent.name, `${origin}/agent/`) }));
      return json({ ok: true });
    }
    return json({ error: 'not_found' }, 404);
  } catch (err) {
    if (/no such table|no such column/i.test(String(err))) return json({ error: 'not_migrated' }, 503);
    throw err;
  }
}

// Called by the lead handler: if the person asked about a specific agent from a profile page, remember that,
// and hand the lead over automatically when that agent has an approved account and the person agreed to sharing.
export async function routeProfileLead(env, leadId, detailsObj, consentKey, waitUntil, origin) {
  try {
    const wanted = clean(detailsObj?.agent, 120);
    const profile = wanted && agentsData.find((a) => !a.sample && a.name === wanted);
    if (!profile) return;
    await env.DB.prepare('UPDATE leads SET requested_agent = ? WHERE id = ?').bind(profile.slug, leadId).run();
    if (consentKey !== 'sharing') return;
    const acct = await env.DB.prepare(`SELECT a.user_id, u.name, u.email FROM agent_accounts a JOIN users u ON u.id = a.user_id WHERE a.agent_slug = ? AND a.status = 'approved'`).bind(profile.slug).first();
    if (!acct) return;
    await env.DB.prepare('UPDATE leads SET agent_user_id = ?, assigned_at = ? WHERE id = ?').bind(acct.user_id, new Date().toISOString(), leadId).run();
    waitUntil(sendEmail(env, { to: acct.email, ...agentLeadEmail(acct.name, `${origin}/agent/`) }));
  } catch (err) {
    console.error('route lead failed', err && err.message); // never lose the lead over routing
  }
}
