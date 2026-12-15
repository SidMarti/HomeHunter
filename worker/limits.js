// Simple abuse limits kept in D1 (reuses the chat_usage table: day = bucket name, who = hashed key).
// If the table is missing the limit is skipped (fails open) so a missing migration never locks people out.
const enc = new TextEncoder();
export const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const clientIp = (request) => request.headers.get('cf-connecting-ip') || 'unknown';

// Returns true when this call is still within `limit` calls per `windowMinutes` for this key.
export async function allow(env, request, name, key, limit, windowMinutes = 60) {
  if (!env.DB) return true;
  const slot = Math.floor(Date.now() / (windowMinutes * 60000));
  const bucket = `${name}:${slot}`;
  const who = (await sha(`${name}|${key}`)).slice(0, 24);
  try {
    await env.DB.prepare('INSERT OR IGNORE INTO chat_usage (day, who, count) VALUES (?, ?, 0)').bind(bucket, who).run();
    await env.DB.prepare('UPDATE chat_usage SET count = count + 1 WHERE day = ? AND who = ?').bind(bucket, who).run();
    const row = await env.DB.prepare('SELECT count FROM chat_usage WHERE day = ? AND who = ?').bind(bucket, who).first();
    return (row?.count ?? 0) <= limit;
  } catch (err) {
    if (/no such table/i.test(String(err))) return true;
    throw err;
  }
}

// Cross-site guard for browser POSTs: if the browser says where the request came from, it must be this site.
export function sameOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try { return new URL(origin).host === new URL(request.url).host; } catch { return false; }
}

export const tooMany = () => new Response(JSON.stringify({ error: 'too_many_requests' }), { status: 429, headers: { 'content-type': 'application/json', 'retry-after': '900' } });

// Reject oversized JSON bodies before parsing (the real forms send well under 20 KB).
export const bodyTooBig = (request, max = 20000) => Number(request.headers.get('content-length') || 0) > max;
