let cached;
// One shared download of /listings.json for any page script that needs the homes.
export const loadListings = () => (cached ??= fetch('/listings.json').then((r) => (r.ok ? r.json() : [])).catch(() => []));
