// Language picker. Pages are translated in the browser with Google Website Translator, loaded ONLY after someone picks a
// language (nothing from Google loads for English readers). The choice is kept in the "googtrans" cookie that the widget reads.
// The English page is always the official version: consent wording and legal text are marked translate="no".
export const LANGS = [
  ['en', 'English'], ['es', 'Español'], ['zh-CN', '中文 (简体)'], ['hi', 'हिन्दी'], ['te', 'తెలుగు'],
  ['ko', '한국어'], ['vi', 'Tiếng Việt'], ['ar', 'العربية'], ['fr', 'Français'], ['pt', 'Português'], ['ru', 'Русский'],
];
const CODES = LANGS.map((l) => l[0]).filter((c) => c !== 'en');

export function currentLang() {
  const m = document.cookie.match(/(?:^|; )googtrans=\/en\/([^;]+)/);
  const code = m ? decodeURIComponent(m[1]) : 'en';
  return CODES.includes(code) ? code : 'en';
}

function clearCookie() {
  const host = location.hostname;
  [`; path=/`, `; path=/; domain=${host}`, `; path=/; domain=.${host}`].forEach((extra) => {
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 GMT${extra}`;
  });
}

export function setLang(code) {
  clearCookie();
  if (code !== 'en' && CODES.includes(code)) document.cookie = `googtrans=/en/${code}; path=/; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
  try { localStorage.setItem('hh.lang', code); } catch { /* private mode */ }
  location.reload();
}

function loadWidget() {
  if (document.getElementById('hh-gt-script')) return;
  window.hhTranslateInit = () => {
    new window.google.translate.TranslateElement({ pageLanguage: 'en', autoDisplay: false, includedLanguages: CODES.join(',') }, 'hh-gt');
  };
  const s = document.createElement('script');
  s.id = 'hh-gt-script';
  s.async = true;
  s.src = 'https://translate.google.com/translate_a/element.js?cb=hhTranslateInit';
  document.head.appendChild(s);
}

export function initTranslate() {
  const lang = currentLang();
  document.querySelectorAll('select[data-lang-picker]').forEach((sel) => {
    sel.value = lang;
    sel.addEventListener('change', () => setLang(sel.value));
  });
  if (lang === 'en') return;
  const note = document.getElementById('hh-tr-note');
  if (note) {
    note.hidden = false;
    const btn = note.querySelector('button');
    if (btn) btn.addEventListener('click', () => setLang('en'));
  }
  loadWidget();
}
