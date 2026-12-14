// Fills the small "days on House Hunter / views / saves" line on every home card.
// One request gets the counts for all listings. Cards added later (search results) are filled too.
let cache = null;
let loading = null;

function fill(root) {
  if (!cache) return;
  (root || document).querySelectorAll('[data-card-stats]').forEach((el) => {
    const d = cache[el.getAttribute('data-card-stats')];
    if (!d) return;
    const days = d.days === 0 ? 'New' : d.days + 'd';
    const v = d.views === 1 ? 'view' : 'views';
    const s = d.saves === 1 ? 'save' : 'saves';
    el.textContent = `${days} · ${d.views.toLocaleString('en-US')} ${v} · ${d.saves.toLocaleString('en-US')} ${s}`;
    el.hidden = false;
  });
}

async function load() {
  if (cache) return;
  if (!loading) {
    loading = fetch('/api/listing-stats/all')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { cache = d; })
      .catch(() => {});
  }
  await loading;
}

export function initCardStats() {
  if (!document.querySelector('[data-card-stats]') && !document.querySelector('.hh-results')) return;
  load().then(() => fill());
  let t;
  new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => fill(), 60); })
    .observe(document.body, { childList: true, subtree: true });
  window.addEventListener('hh:saved-changed', () => { cache = null; loading = null; load().then(() => fill()); });
}
