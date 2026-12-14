// Saved homes live in the visitor's own browser (localStorage). Nothing is sent anywhere.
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
    refreshSaved();
    window.dispatchEvent(new CustomEvent('hh:saved-changed', { detail: { id } }));
  });
  window.addEventListener('hh:refresh-saved', refreshSaved);
  refreshSaved();
}
