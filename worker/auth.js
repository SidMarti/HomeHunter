// Accounts: email + password, server-side sessions in D1, HttpOnly cookie.
// Passwords are hashed with PBKDF2-SHA256 (100k iterations is the Workers maximum) and a per-user salt.
import { sendEmail, emailConfigured, resetEmail, verifyEmail } from './email.js';
import { allow, clientIp, tooMany, bodyTooBig, sameOrigin as sharedSameOrigin } from './limits.js';
const COOKIE = '__Host-hh_session';
const SESSION_DAYS = 30;
const enc = new TextEncoder();

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (hex) => Uint8Array.from(hex.match(/.{2}/g).map((h) => parseInt(h, 16)));

async function hashPassword(password, saltBytes) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations: 100000 }, key, 256);
  return toHex(bits);
}
const sha256 = async (s) => toHex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function readCookie(request) {
  const m = (request.headers.get('cookie') || '').match(new RegExp(`(?:^|; )${COOKIE}=([^;]+)`));
  return m ? m[1] : null;
}
const cookieHeader = (value, maxAge) => `${COOKIE}=${value}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${maxAge}`;

async function createSession(env, userId) {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const now = new Date();
  const exp = new Date(now.getTime() + SESSION_DAYS * 86400000);
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)')
    .bind(await sha256(token), userId, now.toISOString(), exp.toISOString()).run();
  return cookieHeader(token, SESSION_DAYS * 86400);
}

export async function getUser(request, env) {
  const token = readCookie(request);
  if (!token || !env.DB) return null;
  const hash = await sha256(token);
  const now = new Date().toISOString();
  try {
    return (await env.DB.prepare(
      `SELECT u.id, u.email, u.name, u.role, u.email_verified_at FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    ).bind(hash, now).first()) || null;
  } catch (err) {
    // Database not migrated for email yet (no email_verified_at column): still sign people in.
    if (!/no such column/i.test(String(err))) throw err;
    return (await env.DB.prepare(
      `SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`
    ).bind(hash, now).first()) || null;
  }
}

// Cross-site request guard for state-changing calls (on top of SameSite=Lax).
const sameOrigin = sharedSameOrigin;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const clean = (v, max) => String(v ?? '').trim().slice(0, max);

async function readJson(request) {
  if (bodyTooBig(request)) return null;
  try { return await request.json(); } catch { return null; }
}

async function issueToken(env, userId, kind, hours) {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const now = new Date();
  await env.DB.prepare('INSERT INTO email_tokens (token_hash, user_id, kind, created_at, expires_at) VALUES (?, ?, ?, ?, ?)')
    .bind(await sha256(token), userId, kind, now.toISOString(), new Date(now.getTime() + hours * 3600000).toISOString()).run();
  return token;
}

// Looks up a still-valid, unused token of the given kind.
async function findToken(env, token, kind) {
  if (!token || typeof token !== 'string') return null;
  return env.DB.prepare('SELECT token_hash, user_id FROM email_tokens WHERE token_hash = ? AND kind = ? AND used_at IS NULL AND expires_at > ?')
    .bind(await sha256(token), kind, new Date().toISOString()).first();
}

async function sendVerification(env, origin, user) {
  const token = await issueToken(env, user.id, 'verify', 72);
  return sendEmail(env, { to: user.email, ...verifyEmail(user.name, `${origin}/account/verify/?token=${token}`) });
}

export async function handleAuth({ request, env, path, waitUntil = () => {} }) {
  if (!env.DB) return json({ error: 'not_configured' }, 503);
  const method = request.method;

  if (path === '/api/auth/me' && method === 'GET') {
    const u = await getUser(request, env);
    return json({ user: u ? { name: u.name, email: u.email, verified: Boolean(u.email_verified_at), role: u.role } : null });
  }

  if (method !== 'POST' && method !== 'PUT') return json({ error: 'method_not_allowed' }, 405);
  if (!sameOrigin(request)) return json({ error: 'bad_origin' }, 403);

  if (path === '/api/auth/signup' && method === 'POST') {
    if (!(await allow(env, request, 'signup', clientIp(request), 6, 60))) return tooMany();
    const d = await readJson(request);
    if (!d) return json({ error: 'bad_request' }, 400);
    const name = clean(d.name, 100), email = clean(d.email, 200).toLowerCase(), password = String(d.password ?? '');
    if (!name) return json({ error: 'name_required' }, 400);
    if (!EMAIL_RE.test(email)) return json({ error: 'email_invalid' }, 400);
    if (password.length < 10 || password.length > 200) return json({ error: 'password_length' }, 400);
    if (d.terms !== true) return json({ error: 'terms_required' }, 400);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const now = new Date().toISOString();
    try {
      const res = await env.DB.prepare(
        'INSERT INTO users (email, name, pw_hash, pw_salt, role, created_at, terms_accepted_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).bind(email, name, await hashPassword(password, salt), toHex(salt), 'user', now, now).run();
      const id = res.meta.last_row_id;
      const cookie = await createSession(env, id);
      if (emailConfigured(env)) waitUntil(sendVerification(env, new URL(request.url).origin, { id, email, name }).catch(() => {}));
      return json({ ok: true, user: { name, email } }, 200, { 'set-cookie': cookie });
    } catch (err) {
      if (/UNIQUE/i.test(String(err))) return json({ error: 'email_taken' }, 409);
      throw err;
    }
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const d = await readJson(request);
    if (!d) return json({ error: 'bad_request' }, 400);
    const email = clean(d.email, 200).toLowerCase(), password = String(d.password ?? '');
    // Slow down guessing: per address and per account.
    if (!(await allow(env, request, 'login-ip', clientIp(request), 20, 15)) || !(await allow(env, request, 'login-acct', email, 8, 15))) return tooMany();
    const u = await env.DB.prepare('SELECT id, name, email, pw_hash, pw_salt FROM users WHERE email = ?').bind(email).first();
    // Hash even when the user is unknown so response time doesn't reveal which emails exist.
    const attempt = await hashPassword(password, u ? fromHex(u.pw_salt) : new Uint8Array(16));
    if (!u || !safeEqual(attempt, u.pw_hash)) return json({ error: 'invalid_credentials' }, 401);
    const cookie = await createSession(env, u.id);
    return json({ ok: true, user: { name: u.name, email: u.email } }, 200, { 'set-cookie': cookie });
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    const token = readCookie(request);
    if (token) await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(await sha256(token)).run();
    return json({ ok: true }, 200, { 'set-cookie': cookieHeader('', 0) });
  }

  if (path === '/api/auth/forgot' && method === 'POST') {
    if (!emailConfigured(env)) return json({ error: 'email_not_configured' }, 503);
    if (!(await allow(env, request, 'forgot', clientIp(request), 6, 60))) return tooMany();
    const d = await readJson(request);
    const email = clean(d?.email, 200).toLowerCase();
    if (EMAIL_RE.test(email)) {
      const u = await env.DB.prepare('SELECT id, name, email FROM users WHERE email = ?').bind(email).first();
      if (u) {
        // At most 3 reset emails per hour per account.
        const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM email_tokens WHERE user_id = ? AND kind = 'reset' AND created_at > ?")
          .bind(u.id, new Date(Date.now() - 3600000).toISOString()).first();
        if (recent.n < 3) {
          const token = await issueToken(env, u.id, 'reset', 1);
          waitUntil(sendEmail(env, { to: u.email, ...resetEmail(u.name, `${new URL(request.url).origin}/account/reset/?token=${token}`) }));
        }
      }
    }
    // Same answer whether or not the account exists.
    return json({ ok: true });
  }

  if (path === '/api/auth/reset' && method === 'POST') {
    if (!(await allow(env, request, 'reset', clientIp(request), 10, 60))) return tooMany();
    const d = await readJson(request);
    const password = String(d?.password ?? '');
    if (password.length < 10 || password.length > 200) return json({ error: 'password_length' }, 400);
    const t = await findToken(env, d?.token, 'reset');
    if (!t) return json({ error: 'token_invalid' }, 400);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET pw_hash = ?, pw_salt = ? WHERE id = ?').bind(await hashPassword(password, salt), toHex(salt), t.user_id),
      env.DB.prepare('UPDATE email_tokens SET used_at = ? WHERE token_hash = ?').bind(new Date().toISOString(), t.token_hash),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(t.user_id),
    ]);
    return json({ ok: true });
  }

  if (path === '/api/auth/verify' && method === 'POST') {
    const d = await readJson(request);
    const t = await findToken(env, d?.token, 'verify');
    if (!t) return json({ error: 'token_invalid' }, 400);
    const now = new Date().toISOString();
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET email_verified_at = ? WHERE id = ?').bind(now, t.user_id),
      env.DB.prepare('UPDATE email_tokens SET used_at = ? WHERE token_hash = ?').bind(now, t.token_hash),
    ]);
    return json({ ok: true });
  }

  if (path === '/api/auth/resend-verification' && method === 'POST') {
    if (!emailConfigured(env)) return json({ error: 'email_not_configured' }, 503);
    const u = await getUser(request, env);
    if (!u) return json({ error: 'unauthorized' }, 401);
    if (u.email_verified_at) return json({ ok: true });
    const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM email_tokens WHERE user_id = ? AND kind = 'verify' AND created_at > ?")
      .bind(u.id, new Date(Date.now() - 3600000).toISOString()).first();
    if (recent.n >= 3) return json({ error: 'too_many' }, 429);
    waitUntil(sendVerification(env, new URL(request.url).origin, u));
    return json({ ok: true });
  }

  return json({ error: 'not_found' }, 404);
}

// Saved homes for the signed-in user.
export async function handleSaved({ request, env }) {
  if (!env.DB) return json({ error: 'not_configured' }, 503);
  const u = await getUser(request, env);
  if (!u) return json({ error: 'unauthorized' }, 401);
  if (request.method === 'GET') {
    const { results } = await env.DB.prepare('SELECT listing_id FROM saved_homes WHERE user_id = ?').bind(u.id).all();
    return json({ ids: results.map((r) => r.listing_id) });
  }
  if (request.method === 'PUT') {
    if (!sameOrigin(request)) return json({ error: 'bad_origin' }, 403);
    const d = await readJson(request);
    if (!d || !Array.isArray(d.ids)) return json({ error: 'bad_request' }, 400);
    const ids = [...new Set(d.ids.map((x) => clean(x, 80)).filter(Boolean))].slice(0, 500);
    const now = new Date().toISOString();
    await env.DB.batch([
      env.DB.prepare('DELETE FROM saved_homes WHERE user_id = ?').bind(u.id),
      ...ids.map((id) => env.DB.prepare('INSERT INTO saved_homes (user_id, listing_id, created_at) VALUES (?, ?, ?)').bind(u.id, id, now)),
    ]);
    return json({ ok: true, ids });
  }
  return json({ error: 'method_not_allowed' }, 405);
}
