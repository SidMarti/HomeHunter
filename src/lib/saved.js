// Saved homes live in the visitor's browser (localStorage). If the visitor is signed in, they also sync to their account.
let signedIn = false;
async function pushSaved(list) {
  if (!signedIn) return;
  try { await fetch('/api/account/saved', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: list }) }); } catch { /* offline */ }
}
async function syncWithAccount() {
  try {
    const me = await (await fetch('/api/auth/me')).json();
    if (!me.user) return;
    signedIn = true;
    const res = await fetch('/api/account/saved');
    if (!res.ok) return;
    const server = (await res.json()).ids || [];
    // First sync on this browser: combine local and account lists. After that the account is the source of truth.
    let first = true;
    try { first = localStorage.getItem('hh.synced') !== me.user.email; } catch { /* ignore */ }
    const merged = first ? [...new Set([...getSaved(), ...server])] : server;
    setSaved(merged);
    try { localStorage.setItem('hh.synced', me.user.email); } catch { /* ignore */ }
    if (merged.length !== server.length) await pushSaved(merged);
    refreshSaved();
    window.dispatchEvent(new CustomEvent('hh:saved-changed', { detail: {} }));
  } catch { /* offline or not configured */ }
}
const KEY = 'hh.saved';

export function getSaved() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
function setSaved(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* storage blocked */ }
}

export function refreshSaved() {
  const saved = getSaved();
  document.querySelectorAll('[data-save]').forEach((b) => {
    const on = saved.includes(b.getAttribute('data-save'));
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.classList.toggle('is-saved', on);
  });
  document.querySelectorAll('[data-saved-count]').forEach((el) => {
    el.textContent = saved.length ? String(saved.length) : '';
    el.hidden = saved.length === 0;
  });
}

export function initSaved() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('[data-save]');
    if (!btn) return;
    e.preventDefault();
    const id = btn.getAttribute('data-save');
    const saved = getSaved();
    const next = saved.includes(id) ? saved.filter((x) => x !== id) : [...saved, id];
    setSaved(next);
    pushSaved(next);
    try { fetch('/api/listing-stats/save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, on: !saved.includes(id) }) }); } catch { /* ignore */ }
    refreshSaved();
    window.dispatchEvent(new CustomEvent('hh:saved-changed', { detail: { id } }));
  });
  window.addEventListener('hh:refresh-saved', refreshSaved);
  refreshSaved();
  syncWithAccount();
}
