// Probes a running copy of the site (default: local `wrangler dev`) for common security mistakes.
//   npx wrangler dev --local --port 8799   (after building and applying the D1 migrations locally)
//   node scripts/security-test.mjs http://localhost:8799
// Run against a fresh local database: it creates accounts and trips the rate limits on purpose.
const BASE = process.argv[2] || 'http://localhost:8799';
const ORIGIN = new URL(BASE).origin;
let pass = 0, fail = 0;
const ok = (cond, name, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  ' + extra}`); };
const post = (path, body, { origin = ORIGIN, cookie, method = 'POST', raw } = {}) =>
  fetch(BASE + path, { method, headers: { 'content-type': 'application/json', ...(origin ? { origin } : {}), ...(cookie ? { cookie } : {}) }, body: raw ?? JSON.stringify(body) });
const email = `sec${Date.now()}@example.com`;
const pw = 'correct-horse-battery';

// --- headers on a normal page
const home = await fetch(BASE + '/');
for (const [h, v] of [['x-frame-options', 'DENY'], ['x-content-type-options', 'nosniff'], ['referrer-policy', null], ['strict-transport-security', null]]) {
  const got = home.headers.get(h); ok(v ? got === v : !!got, `header ${h}`, `got ${got}`);
}

// --- signup
let r = await post('/api/auth/signup', { name: 'T', email, password: 'short', terms: true }); ok(r.status === 400, 'signup rejects short password', r.status);
r = await post('/api/auth/signup', { name: 'T', email, password: pw, terms: false }); ok(r.status === 400, 'signup requires terms', r.status);
r = await post('/api/auth/signup', { name: 'T', email, password: pw, terms: true }, { origin: 'https://evil.example' }); ok(r.status === 403, 'signup blocks cross-site origin', r.status);
r = await post('/api/auth/signup', { name: 'T', email, password: pw, terms: true }); ok(r.status === 200, 'signup works', r.status);
const setCookie = r.headers.get('set-cookie') || '';
ok(/HttpOnly/i.test(setCookie) && /Secure/i.test(setCookie) && /SameSite=Lax/i.test(setCookie), 'session cookie is HttpOnly, Secure, SameSite', setCookie);
const cookie = setCookie.split(';')[0];
const body = await r.json(); ok(!JSON.stringify(body).match(/hash|salt|pw_/i), 'signup response leaks no password data');
r = await post('/api/auth/signup', { name: 'T', email, password: pw, terms: true }); ok(r.status === 409, 'duplicate email refused', r.status);

// --- session
r = await fetch(BASE + '/api/auth/me', { headers: { cookie } }); ok((await r.json()).user?.email === email, 'session works');
r = await fetch(BASE + '/api/auth/me', { headers: { cookie: '__Host-hh_session=' + '0'.repeat(64) } }); ok((await r.json()).user === null, 'forged session token rejected');
r = await fetch(BASE + '/api/account/saved'); ok(r.status === 401, 'saved homes need sign-in', r.status);
r = await post('/api/account/saved', { ids: ['a'] }, { method: 'PUT', cookie, origin: 'https://evil.example' }); ok(r.status === 403, 'saved homes blocks cross-site write', r.status);
r = await post('/api/account/saved', { ids: ["x'); DROP TABLE users;--", 'ok-1'] }, { method: 'PUT', cookie }); ok(r.status === 200, 'saved homes accepts odd text safely', r.status);
r = await fetch(BASE + '/api/auth/me', { headers: { cookie } }); ok((await r.json()).user?.email === email, 'users table survived injection attempt');
r = await post('/api/auth/logout', {}, { cookie }); r = await fetch(BASE + '/api/auth/me', { headers: { cookie } }); ok((await r.json()).user === null, 'logout kills the session on the server');

// --- login
r = await post('/api/auth/login', { email: "' OR 1=1 --", password: 'x' }); ok(r.status === 401, 'SQL injection in login is just a failed login', r.status);
r = await post('/api/auth/login', { email, password: 'wrong-password-1' }); const e1 = await r.json();
r = await post('/api/auth/login', { email: 'nobody@example.com', password: 'wrong-password-1' }); const e2 = await r.json();
ok(JSON.stringify(e1) === JSON.stringify(e2), 'login error is the same for unknown and known emails');
let limited = false; for (let i = 0; i < 12; i++) { r = await post('/api/auth/login', { email, password: 'guess' + i }); if (r.status === 429) { limited = true; break; } }
ok(limited, 'repeated bad logins get rate limited');
r = await post('/api/auth/login', { email, password: pw }); ok(r.status === 429, 'correct password is also blocked while limited (no free guessing)', r.status);

// --- leads
const lead = { name: 'T Tester', email: 'lead@example.com', phone: '9195550100', consent: true, consentText: 'x', intent: 'test' };
r = await post('/api/lead', { ...lead, consent: false }); ok(r.status === 400, 'lead requires consent', r.status);
r = await post('/api/lead', { ...lead, consentKey: 'made-up' }); ok(r.status === 400, 'lead refuses an unknown consent form type', r.status);
r = await post('/api/lead', lead, { origin: 'https://evil.example' }); ok(r.status === 403, 'lead blocks cross-site origin', r.status);
r = await post('/api/lead', {}, { raw: JSON.stringify({ pad: 'x'.repeat(30000) }) }); ok(r.status === 413 || r.status === 429, 'oversized lead body refused', r.status);
r = await post('/api/lead', { ...lead, name: '<script>alert(1)</script>' }); ok(r.status === 200, 'lead with markup is accepted (escaped when emailed)', r.status);
limited = false; for (let i = 0; i < 12; i++) { r = await post('/api/lead', lead); if (r.status === 429) { limited = true; break; } }
ok(limited, 'lead spam gets rate limited');

// --- stats and chat
const ids = await (await fetch(BASE + '/listings.json')).json(); ok(ids.length > 0 && !('description' in ids[0]), 'listings.json is slim (no long descriptions)');
r = await post('/api/listing-stats/view', { id: ids[0].id }); ok(r.status === 200, 'stats accept a real listing id (worker reads built listings)', r.status);
r = await post('/api/listing-stats/view', { id: 'does-not-exist' }); ok(r.status === 404, 'stats ignore unknown listing ids', r.status);
r = await post('/api/listing-stats/view', { id: 'x' }, { origin: 'https://evil.example' }); ok(r.status === 403, 'stats block cross-site origin', r.status);
r = await post('/api/chat', { messages: [{ role: 'user', content: 'hi' }] }, { origin: 'https://evil.example' }); ok(r.status === 403, 'chat blocks cross-site origin', r.status);

// --- misc
r = await fetch(BASE + '/api/listing-stats/all'); ok(r.headers.get('x-content-type-options') === 'nosniff', 'API answers carry nosniff');
r = await post('/api/lead', {}, { raw: 'null' }); ok(r.status === 400 || r.status === 429, 'lead handles a null body without crashing', r.status);
r = await post('/api/auth/login', {}, { raw: '[1,2]' }); ok(r.status < 500, 'login handles odd JSON without crashing', r.status);
r = await fetch(BASE + '/api/nope'); ok(r.status !== 500, 'unknown api path does not crash', r.status);
r = await fetch(BASE + '/.env'); ok(r.status === 404 || (await r.text()).length < 5000 && !/SECRET|API_KEY/i.test(await r.clone().text()), 'no secrets served at /.env');
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
