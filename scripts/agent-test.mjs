// Checks the agent accounts and lead dashboard API against a running local `wrangler dev` with a FRESH local database.
//   rm -rf .wrangler-test && npx wrangler d1 execute househunt --local --persist-to .wrangler-test --file=schema.sql
//   (then each migrations/*.sql; "duplicate column" errors are harmless)
//   npx wrangler dev --local --persist-to .wrangler-test --port 8798
//   node scripts/agent-test.mjs http://localhost:8798 .wrangler-test
// Needs a non-sample agent named "Test Agent Real" (slug test-agent-real) in src/data/agents.json at build time.
import { execSync } from 'node:child_process';
const BASE = process.argv[2] || 'http://localhost:8798';
const PERSIST = process.argv[3] || '.wrangler-test';
const ORIGIN = new URL(BASE).origin;
let pass = 0, fail = 0;
const ok = (c, n, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n}${c ? '' : '  ' + x}`); };
const call = (path, body, { cookie, origin = ORIGIN, method } = {}) => fetch(BASE + path, {
  method: method || (body === undefined ? 'GET' : 'POST'),
  headers: { 'content-type': 'application/json', ...(origin && body !== undefined ? { origin } : {}), ...(cookie ? { cookie } : {}) },
  body: body === undefined ? undefined : JSON.stringify(body),
});
const sql = (q) => execSync(`npx wrangler d1 execute househunt --local --persist-to ${PERSIST} --command "${q}"`, { stdio: 'pipe' });
const t = Date.now(), pw = 'correct-horse-battery';
async function signup(tag) {
  const r = await call('/api/auth/signup', { name: tag, email: `${tag}${t}@example.com`.toLowerCase(), password: pw, terms: true });
  return { cookie: (r.headers.get('set-cookie') || '').split(';')[0], email: `${tag}${t}@example.com`.toLowerCase(), status: r.status };
}
const lead = (extra) => call('/api/lead', { name: 'Lead Person', email: 'lead@example.com', phone: '9195551234', consent: true, ...extra });

let r = await call('/api/agent/me'); ok(r.status === 401, 'me needs sign-in', r.status);
r = await call('/api/agent/leads'); ok(r.status === 401, 'leads need sign-in', r.status);

const A = await signup('agentA'), B = await signup('adminB'), C = await signup('plainC');
ok(A.cookie && B.cookie && C.cookie, 'three accounts created', `${A.status} ${B.status} ${C.status}`);
sql(`UPDATE users SET role='admin' WHERE email='${B.email}'`);

r = await call('/api/agent/leads', undefined, { cookie: A.cookie }); ok(r.status === 403, 'non-agent cannot read leads', r.status);
r = await call('/api/agent/apply', { brokerage: 'X', license: '1' }, { cookie: A.cookie }); ok(r.status === 400, 'apply rejects bad license', r.status);
r = await call('/api/agent/apply', { brokerage: 'Test Realty', license: '123456' }, { cookie: A.cookie }); ok(r.status === 400 && r.d?.error === 'terms_required' || r.status === 400, 'apply needs terms', r.status);
r = await call('/api/agent/apply', { brokerage: 'Test Realty', license: '123456', phone: '9195550000', terms: true }, { cookie: A.cookie }); ok(r.status === 200, 'apply works', r.status);
r = await call('/api/agent/apply', { brokerage: 'Test Realty', license: '123456' }, { cookie: A.cookie }); ok(r.status === 409, 'apply twice refused', r.status);
r = await call('/api/agent/apply', { brokerage: 'Test Realty', license: '123456' }, { cookie: A.cookie, origin: 'https://evil.example' }); ok(r.status === 403, 'apply blocks cross-site', r.status);
r = await call('/api/agent/leads', undefined, { cookie: A.cookie }); ok(r.status === 403, 'pending agent sees no leads', r.status);
r = await call('/api/agent/admin/applications', undefined, { cookie: A.cookie }); ok(r.status === 403, 'agent cannot list applications', r.status);
r = await call('/api/agent/admin/review', { userId: 1, action: 'approve' }, { cookie: C.cookie }); ok(r.status === 403, 'plain user cannot approve', r.status);

r = await call('/api/agent/admin/applications', undefined, { cookie: B.cookie }); let d = await r.json();
const app = d.applications?.find((x) => x.email === A.email);
ok(r.status === 200 && app && app.status === 'pending', 'admin sees pending application', JSON.stringify(d).slice(0, 200));
ok(d.slugs?.includes('test-agent-real') && !d.slugs.some((s) => s.startsWith('sample')), 'only real profiles offered', JSON.stringify(d.slugs));

// leads before approval: profile request is remembered but not assigned
r = await lead({ intent: 'agent-profile', consentKey: 'sharing', details: { agent: 'Test Agent Real' } }); ok(r.status === 200, 'profile lead accepted early', r.status);
r = await call('/api/agent/admin/review', { userId: app.user_id, action: 'approve', slug: 'sample-agent-one' }, { cookie: B.cookie }); ok(r.status === 400, 'cannot link a sample profile', r.status);
r = await call('/api/agent/admin/review', { userId: app.user_id, action: 'approve', slug: 'test-agent-real' }, { cookie: B.cookie }); ok(r.status === 200, 'admin approves agent', r.status);

r = await lead({ intent: 'seller', name: '<img src=x onerror=alert(1)>', consentKey: 'sharing' }); ok(r.status === 200, 'sharing lead L1', r.status);
r = await lead({ intent: 'seller', name: 'Default Consent Lead' }); ok(r.status === 200, 'default-consent lead L2', r.status);
r = await lead({ intent: 'agent-profile', name: 'Profile Lead', consentKey: 'sharing', details: { agent: 'Test Agent Real' } }); ok(r.status === 200, 'profile lead L3 (auto-routes)', r.status);
r = await lead({ intent: 'agent-profile', name: 'Profile NoShare', consentKey: 'default', details: { agent: 'Test Agent Real' } }); ok(r.status === 200, 'profile lead L4 (default consent)', r.status);

r = await call('/api/agent/leads', undefined, { cookie: B.cookie }); d = await r.json();
const by = (n) => d.leads.find((l) => l.name === n);
const L1 = by('<img src=x onerror=alert(1)>'), L2 = by('Default Consent Lead'), L3 = by('Profile Lead'), L4 = by('Profile NoShare');
ok(r.status === 200 && L1 && L2 && L3 && L4, 'admin sees all leads', JSON.stringify(d).slice(0, 200));
ok(L3.agent_user_id === app.user_id, 'profile lead auto-assigned to approved agent');
ok(L4.agent_user_id == null && L4.requested_agent === 'test-agent-real', 'default-consent profile lead NOT auto-assigned');
ok(L1.can_share === 1 && L2.can_share === 0, 'can_share flags are right', `${L1.can_share} ${L2.can_share}`);

r = await call('/api/agent/admin/assign', { leadId: L2.id, userId: app.user_id }, { cookie: B.cookie }); ok(r.status === 400 && (await r.json()).error === 'no_sharing_consent', 'cannot assign lead without sharing consent');
r = await call('/api/agent/admin/assign', { leadId: L4.id, userId: app.user_id }, { cookie: B.cookie }); ok(r.status === 400, 'cannot assign default-consent profile lead', r.status);
r = await call('/api/agent/admin/assign', { leadId: L1.id, userId: B.email }, { cookie: B.cookie }); ok(r.status === 400, 'assign rejects junk user id', r.status);
r = await call('/api/agent/admin/assign', { leadId: L1.id, userId: 99999 }, { cookie: B.cookie }); ok(r.status === 400, 'assign rejects unknown agent', r.status);
r = await call('/api/agent/admin/assign', { leadId: L1.id, userId: app.user_id }, { cookie: A.cookie }); ok(r.status === 403, 'agent cannot assign', r.status);
r = await call('/api/agent/admin/assign', { leadId: L1.id, userId: app.user_id }, { cookie: B.cookie }); ok(r.status === 200, 'admin assigns L1', r.status);

r = await call('/api/agent/leads', undefined, { cookie: A.cookie }); d = await r.json();
const names = (d.leads || []).map((l) => l.name).sort();
ok(r.status === 200 && names.length === 2 && names.includes('Profile Lead') && names.includes('<img src=x onerror=alert(1)>'), 'agent sees only own two leads', JSON.stringify(names));
ok(!JSON.stringify(d).match(/agent_user_id|requested_agent|can_share/), 'agent view hides internal fields');

r = await call('/api/agent/lead', { id: L1.id, status: 'contacted', note: 'called' }, { cookie: A.cookie }); ok(r.status === 200, 'agent updates own lead', r.status);
r = await call('/api/agent/lead', { id: L2.id, status: 'contacted', note: 'sneaky' }, { cookie: A.cookie }); ok(r.status === 404, 'agent cannot touch someone else\'s lead', r.status);
r = await call('/api/agent/lead', { id: L1.id, status: 'hacked' }, { cookie: A.cookie }); ok(r.status === 400, 'bad status refused', r.status);
r = await call('/api/agent/lead', { id: 'x', status: 'new' }, { cookie: A.cookie }); ok(r.status === 400, 'bad id refused', r.status);
r = await call('/api/agent/lead', { id: L1.id, status: 'new', note: '' }, { cookie: A.cookie, origin: 'https://evil.example' }); ok(r.status === 403, 'update blocks cross-site', r.status);
r = await call('/api/agent/lead', { id: L1.id, status: 'new' }, { cookie: C.cookie }); ok(r.status === 403, 'plain user cannot update', r.status);
r = await call('/api/agent/admin/assign', { leadId: L1.id, userId: null }, { cookie: B.cookie }); ok(r.status === 200, 'admin can unassign', r.status);
r = await call('/api/agent/leads', undefined, { cookie: A.cookie }); d = await r.json(); ok(d.leads.length === 1, 'unassigned lead disappears from agent', d.leads?.length);
r = await call('/api/agent/admin/review', { userId: app.user_id, action: 'suspend' }, { cookie: B.cookie }); ok(r.status === 200, 'admin suspends');
r = await call('/api/agent/leads', undefined, { cookie: A.cookie }); ok(r.status === 403, 'suspended agent locked out', r.status);
r = await call('/api/agent/admin/review', { userId: app.user_id, action: 'bogus' }, { cookie: B.cookie }); ok(r.status === 400, 'bad action refused', r.status);
r = await call('/api/auth/me', undefined, { cookie: B.cookie }); d = await r.json(); ok(d.user?.role === 'admin', 'me reports role');
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
