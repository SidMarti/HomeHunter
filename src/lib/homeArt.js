// Placeholder "photos" drawn as SVG so sample listings never use real or copyrighted images.
const PALETTES = [
  { wall: '#d9c7a8', roof: '#5b4636', door: '#2f4a6b', sky: ['#cfe3f5', '#eef5fb'], lawn: '#7fa86a' },
  { wall: '#e8e1d3', roof: '#3d4a5c', door: '#a3442f', sky: ['#d6e6f2', '#f3f7fa'], lawn: '#8bb07a' },
  { wall: '#b9c7cf', roof: '#4a3f3a', door: '#c9902e', sky: ['#dbe9f4', '#f6f9fc'], lawn: '#74a263' },
  { wall: '#e3b99a', roof: '#6b3b2c', door: '#1f3a55', sky: ['#f0dcc8', '#fbf3ea'], lawn: '#8aa968' },
  { wall: '#cfd8c4', roof: '#46525f', door: '#7a2f2f', sky: ['#d4e8f0', '#f2f8fa'], lawn: '#79a86b' },
  { wall: '#efe7da', roof: '#2f3b4c', door: '#3b6b4f', sky: ['#dce9f6', '#f7fafd'], lawn: '#86ad72' },
];

const escAttr = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}

const win = (x, y, w = 34, h = 40) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="#f6fbff" stroke="rgba(0,0,0,.18)" stroke-width="2"/><path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="rgba(0,0,0,.18)" stroke-width="2"/>`;

function front(p, seed) {
  const two = seed % 2 === 0;
  const top = two ? 70 : 110;
  const body = two
    ? `<rect x="90" y="${top}" width="220" height="140" fill="${p.wall}"/><path d="M80 ${top} L200 22 L320 ${top}Z" fill="${p.roof}"/>${win(118, 96)}${win(248, 96)}${win(118, 160)}${win(248, 160)}`
    : `<rect x="70" y="${top}" width="260" height="100" fill="${p.wall}"/><path d="M58 ${top} L200 52 L342 ${top}Z" fill="${p.roof}"/>${win(96, 134)}${win(270, 134)}`;
  return `${body}<rect x="178" y="${two ? 168 : 150}" width="44" height="${two ? 42 : 60}" rx="3" fill="${p.door}"/><circle cx="214" cy="${two ? 190 : 182}" r="2.5" fill="#f5deb3"/>`;
}

function backyard(p) {
  return `<rect x="40" y="96" width="190" height="114" fill="${p.wall}"/><path d="M30 96 L135 46 L240 96Z" fill="${p.roof}"/>${win(64, 120)}${win(150, 120)}
  <rect x="230" y="168" width="130" height="10" fill="#b08a5b"/><rect x="236" y="178" width="6" height="32" fill="#8a6b43"/><rect x="348" y="178" width="6" height="32" fill="#8a6b43"/>
  <circle cx="320" cy="150" r="26" fill="#5f8f55"/><rect x="316" y="165" width="8" height="45" fill="#6b4b2e"/>`;
}

function kitchen(p) {
  return `<rect width="400" height="300" fill="${p.sky[1]}"/><rect y="200" width="400" height="100" fill="#cdbfa8"/>
  <rect x="30" y="60" width="150" height="50" fill="${p.roof}"/><rect x="30" y="130" width="340" height="70" fill="${p.wall}"/>
  <rect x="30" y="124" width="340" height="10" fill="#efefef"/><rect x="220" y="40" width="120" height="70" rx="3" fill="#f6fbff" stroke="rgba(0,0,0,.18)" stroke-width="2"/>
  <rect x="90" y="210" width="220" height="56" rx="4" fill="${p.roof}"/><rect x="82" y="204" width="236" height="10" rx="3" fill="#efefef"/>
  <circle cx="150" cy="150" r="9" fill="rgba(0,0,0,.12)"/><circle cx="190" cy="150" r="9" fill="rgba(0,0,0,.12)"/>`;
}

function living(p) {
  return `<rect width="400" height="300" fill="${p.sky[1]}"/><rect y="210" width="400" height="90" fill="#cdbfa8"/>
  <rect x="50" y="50" width="130" height="110" rx="3" fill="#f6fbff" stroke="rgba(0,0,0,.18)" stroke-width="3"/><path d="M115 50v110M50 105h130" stroke="rgba(0,0,0,.18)" stroke-width="3"/>
  <rect x="120" y="160" width="190" height="60" rx="12" fill="${p.door}"/><rect x="110" y="190" width="30" height="40" rx="8" fill="${p.door}"/><rect x="290" y="190" width="30" height="40" rx="8" fill="${p.door}"/>
  <rect x="215" y="240" width="130" height="28" rx="6" fill="rgba(0,0,0,.1)"/><rect x="330" y="120" width="28" height="100" rx="3" fill="${p.roof}"/>`;
}

export function art(seed, variant = 0, label = '') {
  const s = hash(String(seed));
  const p = PALETTES[s % PALETTES.length];
  const v = variant % 4;
  const exterior = v === 0 || v === 1;
  const bg = exterior
    ? `<rect width="400" height="300" fill="url(#sky${s}${v})"/><rect y="208" width="400" height="92" fill="${p.lawn}"/>`
    : '';
  const scene = v === 0 ? front(p, s) : v === 1 ? backyard(p) : v === 2 ? kitchen(p) : living(p);
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${escAttr(label || 'Sample home illustration')}" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="sky${s}${v}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient></defs>${bg}${scene}</svg>`;
}

// TEMPORARY design stand-ins: three royalty-free exterior photos (Unsplash) rotated across homes.
// They are NOT photos of the listed homes and are always labelled "Sample photo". Remove at launch
// (set USE_SAMPLE_PHOTOS to false) once real MLS photos are available.
export const USE_SAMPLE_PHOTOS = true;
export function samplePhoto(id, size = 'sm', alt = 'Sample photo, not this home') {
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 9973;
  const n = (h % 3) + 1;
  return `<img class="hh-samplephoto" src="/img/sample-${n}-${size}.webp" alt="${escAttr(alt)}" loading="lazy" decoding="async" />`;
}
