// Reads the built listings (/listings.json, a static asset) so the Worker never bundles the data itself.
// Cached for a few minutes per Worker instance.
let cache = { at: 0, rows: null };
export async function loadListings(env, origin) {
  if (cache.rows && Date.now() - cache.at < 300000) return cache.rows;
  try {
    const res = await env.ASSETS.fetch(new Request(new URL('/listings.json', origin)));
    if (res.ok) cache = { at: Date.now(), rows: await res.json() };
  } catch { /* keep any older copy */ }
  return cache.rows || [];
}
