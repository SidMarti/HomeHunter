// Real first-party counts per listing: days on House Hunter, views, saves.
// Nothing is faked or padded. If the table is missing the API says so and the page hides the line.
import { loadListings } from './data.js';
import { allow, clientIp, sameOrigin, tooMany } from './limits.js';

// Only count activity for listings that exist on the site. When the MLS feed replaces the sample data,
// load the live listing IDs here instead.
const BOT = /bot|crawl|spider|slurp|preview|monitor|headless|curl|wget/i;
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const shape = (row) => ({
  days: Math.max(0, Math.floor((Date.now() - new Date(row.first_seen).getTime()) / 86400000)),
  views: row.views,
  saves: row.saves,
});

// Best effort: a missing table must never break the page view or the save.
async function logEvent(env, id, kind, at) {
  try {
    await env.DB.prepare('INSERT INTO listing_events (listing_id, kind, at) VALUES (?, ?, ?)').bind(id, kind, at).run();
    await env.DB.prepare('DELETE FROM listing_events WHERE at < ?').bind(new Date(Date.now() - 3 * 86400000).toISOString()).run();
  } catch { /* table not created yet */ }
}

export async function handleStats({ request, env }) {
  if (!env.DB) return json({ error: 'not_configured' }, 503);
  const url = new URL(request.url);
  const KNOWN = new Set((await loadListings(env, url.origin)).map((l) => l.id));
  const now = new Date().toISOString();
  try {
    if (request.method === 'GET' && url.pathname === '/api/listing-stats/trending') {
      // Most viewed and saved in the past 24 hours. Empty until there is real activity.
      const since = new Date(Date.now() - 86400000).toISOString();
      try {
        const { results } = await env.DB.prepare(
          'SELECT listing_id, COUNT(*) AS n FROM listing_events WHERE at >= ? GROUP BY listing_id ORDER BY n DESC, listing_id LIMIT 12').bind(since).all();
        return json({ ids: results.filter((r) => KNOWN.has(r.listing_id)).map((r) => r.listing_id) });
      } catch (err) {
        if (/no such table/i.test(String(err))) return json({ ids: [] });
        throw err;
      }
    }
    if (request.method === 'GET' && url.pathname === '/api/listing-stats/all') {
      const { results } = await env.DB.prepare('SELECT listing_id, first_seen, views, saves FROM listing_stats').all();
      const out = Object.fromEntries([...KNOWN].map((id) => [id, { days: 0, views: 0, saves: 0 }]));
      for (const r of results) if (KNOWN.has(r.listing_id)) out[r.listing_id] = shape(r);
      return json(out);
    }
    if (request.method === 'GET') {
      const id = url.searchParams.get('id') || '';
      if (!KNOWN.has(id)) return json({ error: 'not_found' }, 404);
      await env.DB.prepare('INSERT OR IGNORE INTO listing_stats (listing_id, first_seen) VALUES (?, ?)').bind(id, now).run();
      const row = await env.DB.prepare('SELECT first_seen, views, saves FROM listing_stats WHERE listing_id = ?').bind(id).first();
      return json(shape(row));
    }
    if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
    if (!sameOrigin(request)) return json({ error: 'bad_origin' }, 403);
    if (!(await allow(env, request, 'stats', clientIp(request), 300, 60))) return tooMany();
    let d; try { d = await request.json(); } catch { return json({ error: 'bad_request' }, 400); }
    const id = String(d?.id ?? '');
    if (!KNOWN.has(id)) return json({ error: 'not_found' }, 404);
    await env.DB.prepare('INSERT OR IGNORE INTO listing_stats (listing_id, first_seen) VALUES (?, ?)').bind(id, now).run();
    if (url.pathname.endsWith('/view')) {
      if (!BOT.test(request.headers.get('user-agent') || '')) {
        await env.DB.prepare('UPDATE listing_stats SET views = views + 1 WHERE listing_id = ?').bind(id).run();
        await logEvent(env, id, 'view', now);
      }
    } else if (url.pathname.endsWith('/save')) {
      const sql = d.on ? 'UPDATE listing_stats SET saves = saves + 1 WHERE listing_id = ?'
                       : 'UPDATE listing_stats SET saves = MAX(saves - 1, 0) WHERE listing_id = ?';
      await env.DB.prepare(sql).bind(id).run();
      if (d.on) await logEvent(env, id, 'save', now);
    } else return json({ error: 'not_found' }, 404);
    return json({ ok: true });
  } catch (err) {
    if (/no such table/i.test(String(err))) return json({ error: 'not_configured' }, 503);
    throw err;
  }
}
