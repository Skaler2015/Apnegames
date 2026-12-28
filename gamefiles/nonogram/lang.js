/* Nonogram for Apne Games: the languages. The English text is the key; another language is one file with a list of "English|translation" lines, like hi.js.
   {0}, {1} stand for values. A text without a translation stays English, so nothing is ever empty. To add a language: make xx.js, name it here, and give it a button in the settings window. */
(() => {
  'use strict';
  const NAMES = { en: 'English', hi: 'हिन्दी' }, table = {};
  const text = lang => { const t = table[lang] || {}; return (s, ...a) => { const x = t[s]; if (x === undefined && lang !== 'en') text.missing?.(s); return a.length ? (x ?? s).replace(/\{(\d)\}/g, (m, i) => a[i] ?? '') : x ?? s; }; };
  text.add = (lang, lines) => { table[lang] = Object.fromEntries(lines.trim().split('\n').map(l => { const i = l.indexOf('|'); return [l.slice(0, i), l.slice(i + 1)]; })); text[lang] = table[lang]; };
  /* English needs no file. For another language its file is fetched first; without it the game starts in English. */
  text.need = (lang, then) => { if (lang === 'en' || table[lang]) return then(); const f = (window.APNE?.files || []).find(f => f.includes(`/nonogram/${lang}.js`)); if (!f) return then(); const s = document.createElement('script'); s.src = f; s.onload = s.onerror = () => then(); document.head.append(s); };
  text.pick = () => { const o = window.Apne?.pref('nono', {}).lang; return NAMES[o] ? o : NAMES[window.APNE?.lang] ? window.APNE.lang : 'en'; };
  text.NAMES = NAMES; window.ApneNonogramText = text;
})();
