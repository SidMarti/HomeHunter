// Static site is served by Workers Assets. Only /api/* runs this code.
import { handleLead } from './lead.js';
import { handleAuth, handleSaved } from './auth.js';
import { handleStats } from './stats.js';
import { handleChat } from './chat.js';
import { handleAgent } from './agent.js';

// Static pages get their security headers from public/_headers. API answers get them here.
const API_HEADERS = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cross-origin-resource-policy': 'same-origin' };

async function api(promise) {
  let res;
  try { res = await promise; } catch (err) {
    console.error('api error', err && err.message);
    res = new Response(JSON.stringify({ error: 'server_error' }), { status: 500, headers: { 'content-type': 'application/json' } });
  }
  const out = new Response(res.body, res);
  for (const [k, v] of Object.entries(API_HEADERS)) out.headers.set(k, v);
  if (!out.headers.has('cache-control')) out.headers.set('cache-control', 'no-store');
  return out;
}

async function route(request, env, ctx, url) {
  if (url.pathname === '/api/lead') {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
    return handleLead({ request, env, waitUntil: (p) => ctx.waitUntil(p) });
  }
  if (url.pathname.startsWith('/api/auth/')) return handleAuth({ request, env, path: url.pathname, waitUntil: (p) => ctx.waitUntil(p) });
  if (url.pathname.startsWith('/api/agent/')) return handleAgent({ request, env, path: url.pathname, waitUntil: (p) => ctx.waitUntil(p) });
  if (url.pathname === '/api/account/saved') return handleSaved({ request, env });
  if (url.pathname === '/api/chat') return handleChat({ request, env });
  if (url.pathname.startsWith('/api/listing-stats')) return handleStats({ request, env });
  return new Response(JSON.stringify({ error: 'not_found' }), { status: 404, headers: { 'content-type': 'application/json' } });
}

export default {
  // Daily tidy-up so old sessions, tokens and counters do not pile up (cron in wrangler.toml).
  async scheduled(event, env, ctx) {
    if (!env.DB) return;
    const now = new Date().toISOString();
    ctx.waitUntil(env.DB.batch([
      env.DB.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now),
      env.DB.prepare('DELETE FROM email_tokens WHERE expires_at < ?').bind(now),
      env.DB.prepare('DELETE FROM chat_usage').bind(),
    ]).catch((e) => console.error('cleanup failed', e && e.message)));
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return api(route(request, env, ctx, url));
    return env.ASSETS.fetch(request);
  },
};
