// Imię, telefon i e-mail z CV: tylko do raportu końcowego, żeby można było od razu zadzwonić. Zostają w pamięci tej karty.
import { fold } from '../zamazywarka/dane.js';
const INNE_NUMERY = /\b(?:nip|regon|krs|pesel|konto|iban|faktur\w*)\b/;

/** linie: [{ words: [{ text }] }], traf: Set słów uznanych za dane osobowe -> { imie, tel, telLink, mail } */
export function znajdzKontakt(linie, traf) {
  let tel = null, mail = '', imie = '';
  for (const l of linie) {
    const t = l.words.map(w => w.text).join(' '), z = fold(t);
    if (!mail) mail = (t.replace(/\s?[@©®]\s?/g, '@').match(/[\w.+\-]+@[\w\-]+(?:\.[\w\-]+)+/) || [])[0] || '';
    if (!tel?.pewny && !INNE_NUMERY.test(z)) {
      const m = t.match(/(?<![\d.\/])(?:(\+\s?\d{1,3}|00\s?\d{2})[\s\-.]?)?\(?(\d{2,3})\)?[\s\-.]?(\d{3})[\s\-.]?(\d{2,3})(?:[\s\-.]?(\d{2,3}))?(?![\d\/])/), c = m && m.slice(2).filter(Boolean).join('');
      const pewny = /\btel|telefon|\bkom\b|phone|mobile/.test(z);
      if (c?.length === 9 && (pewny || !tel)) { const kier = (m[1] || '+48').replace(/\s/g, '').replace(/^00/, '+'); tel = { pewny, link: kier + c, tekst: (kier === '+48' ? '' : kier + ' ') + c.replace(/(\d{3})(?=\d)/g, '$1 ') }; }
    }
  }
  for (const l of linie.slice(0, 40)) {                 // nazwisko: pierwszy ciąg zamazanych słów z wielkiej litery
    const s = []; for (const w of l.words) { const c = w.text.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''); if (traf.has(w) && /^\p{Lu}[\p{L}\-’']+$/u.test(c)) { s.push(c); if (/[,;|]$/.test(w.text)) break; } else if (s.length) break; }
    if (s.length > 1 && s.length < 5 && !/\b(?:ul|al|os|pl)\.|\d{2}-\d{3}/.test(l.words.map(w => w.text).join(' ').split(s[0])[0])) { imie = s.map(x => x === x.toUpperCase() ? x[0] + x.slice(1).toLowerCase() : x).join(' '); break; }
  }
  return { imie, tel: tel?.tekst || '', telLink: tel?.link || '', mail };
}
