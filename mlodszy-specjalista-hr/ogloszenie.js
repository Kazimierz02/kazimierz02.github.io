// Pobiera ogłoszenie z linku, czyści je z menu i reklam oraz wybiera najważniejsze informacje.
import { fold } from '../zamazywarka/dane.js';
import { sekcja } from './dopasuj.js?v=18';
export class BladLinku extends Error {}

// ---------- pobieranie przez odizolowaną ramkę ----------
let ramka;
const otworzRamke = () => ramka ??= new Promise((ok, zle) => {
  const f = document.createElement('iframe'); f.hidden = true; f.setAttribute('sandbox', 'allow-scripts'); f.src = new URL('./pobierz.html', import.meta.url).href;
  const s = e => { if (e.source === f.contentWindow && e.data?.gotowe) { removeEventListener('message', s); ok(f); } };
  addEventListener('message', s); document.body.append(f); setTimeout(() => { zle(new BladLinku('Nie udało się połączyć. Wklej treść ogłoszenia niżej.')); ramka = null; }, 15000);
});
const RECZNIE = ' Otwórz je w przeglądarce, skopiuj treść i wklej niżej.';
export function adresZ(t) {
  let u; try { u = new URL(/^https?:\/\//i.test(t.trim()) ? t.trim() : 'https://' + t.trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || u.username || !/\.[a-z]{2,}$/i.test(u.hostname) || /\s/.test(t.trim())) return null;
  u.hash = ''; [...u.searchParams.keys()].forEach(k => /^(?:utm_|fbclid|gclid|s$|searchId)/.test(k) && u.searchParams.delete(k)); return u.href;
}
export async function pobierz(tekstLinku) {
  const adres = adresZ(tekstLinku); if (!adres) throw new BladLinku('To nie wygląda na link do ogłoszenia.');
  const f = await otworzRamke(), id = Math.random();
  const d = await new Promise((ok, zle) => {
    const t = setTimeout(() => { removeEventListener('message', s); zle(new BladLinku('Ta strona nie odpowiada.' + RECZNIE)); }, 60000);
    const s = e => { if (e.source !== f.contentWindow || e.data?.id !== id) return; clearTimeout(t); removeEventListener('message', s); ok(e.data); };
    addEventListener('message', s); f.contentWindow.postMessage({ id, adres }, '*');
  });
  if (d.blad) throw new BladLinku(d.blad === 'limit' ? 'Za dużo prób naraz. Odczekaj minutę i spróbuj ponownie.' : 'Nie udało się odczytać tego ogłoszenia.' + RECZNIE);
  if (typeof d.tekst !== 'string' || /Warning: Target URL returned error [45]|Just a moment\.\.\.|requiring CAPTCHA/i.test(d.tekst.slice(0, 1500))) throw new BladLinku('Ta strona blokuje odczyt ogłoszenia.' + RECZNIE);
  return zMarkdown(d.tekst, d.dane && typeof d.dane === 'object' ? d.dane : null);
}

// ---------- czyszczenie ----------
const KONIEC = /^(?:similar offers|podobne oferty|sprawdz podobne|inne oferty|polecane oferty|rekomendowane|zobacz (?:tez|podobne)|summary of the offer|by applying|informujemy, ze administrator|©)/;
const SMIECI = /^(?:save|apply|aplikuj(?: teraz| szybko)?|zapisz|udostepnij|share|log in|zaloguj sie|show menu|hide menu|search|more|favorites|zlokalizuj sie.*|samochod|komunikacja|rower|pieszo|new|nowosc|przejdz do .*|opens in a new tab|\[x\]|image \d+.*)$/;
export function zMarkdown(md, ld = null) {
  const tytul = (md.match(/^Title:\s*(.+)$/m) || [])[1] || '';
  let l = md.split(/^Markdown Content:\s*$/m).pop().replace(/!\[[^\]]*\]\([^)]*\)/g, '').split('\n').map(x => x.trim());
  const h1 = l.findIndex(x => /^#\s+\S/.test(x)); if (h1 > 0 && h1 < l.length * .6) l = l.slice(h1);
  const out = []; let tag = false;
  for (let x of l) {
    if (!x || /^[*\-_\s]+$/.test(x)) continue;
    const bezLinkow = x.replace(/^(?:[*\-]|\d+\.)\s+/, '').replace(/\[[^\]]*\]\([^)]*\)/g, '').trim();
    if (!bezLinkow && !/^#/.test(x)) continue;                                   // wiersz z samych linków = menu
    x = x.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/^(#+\s*)?\*\*(.+?)\*\*\s*$/, (_, a, b) => (a || (/:$/.test(b) || b.length < 40 ? '## ' : '')) + b).replace(/\*\*(.+?):?\*\*:?\s*(?=\S)/g, (m, a) => /:\*\*|\*\*:/.test(m) ? a + ': ' : a + ' ').replace(/\*\*|__|`/g, '').replace(/\\([*_#\-])/g, '$1');
    const pkt = /^(?:[*\-+]|\d+\.)\s+/.test(x), b = x.replace(/^(?:[*\-+]|\d+\.)\s+/, ''), h = b.match(/^(#+)\s*(.+)$/), t = (h ? h[2] : b).replace(/\s+/g, ' ').trim(), f = fold(t);
    if (KONIEC.test(f)) break; if (!t || SMIECI.test(f) || t.length < 2) continue;
    if (tag) { tag = false; if (/^[ABC][12]$/.test(t)) { out[out.length - 1] += ' ' + t; continue; } if (/^(?:junior|regular|mid|senior|advanced|master|nice to have|basic|podstawowy|sredni|zaawansowany)$/.test(f)) continue; }
    if (h && h[1].length < 4) out.push('', '# ' + t.replace(/:$/, '')); else { out.push(pkt || h ? '- ' + t : t); tag = !!h; }
  }
  return { tytul, ld, tekst: out.join('\n').replace(/\n{3,}/g, '\n\n').trim() };
}

// ---------- podsumowanie ----------
const skroc = (t, n = 120) => { if (t.length <= n) return t; const c = t.slice(0, n), p = Math.max(c.lastIndexOf(','), c.lastIndexOf(' oraz ')); return (p > n * .4 ? c.slice(0, p) : c.slice(0, c.lastIndexOf(' '))) + '…'; };
const txt = v => typeof v === 'string' || typeof v === 'number' ? String(v).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
const UM = [['umowa o pracę', /umow\w+ o prac|\buop\b|employment contract|permanent|full_time/], ['umowa zlecenie', /umow\w+ zlecen|mandate|\buz\b/], ['B2B', /\bb2b\b/], ['umowa o dzieło', /umow\w+ o dzielo/], ['staż lub praktyki', /umow\w+ o staz|umow\w+ o praktyk|internship/]];
export function podsumuj({ tekst, tytul = '', ld = null }) {
  const f = fold(tekst), wiersze = tekst.split('\n').map(l => l.replace(/^[#\-•*]\s*/, '').trim()).filter(Boolean), pole = re => { const l = wiersze.find(x => re.test(fold(x)) && x.includes(':') && x.length < 160); return l ? l.slice(l.indexOf(':') + 1).trim() : ''; };
  let stan = txt(ld?.title), firma = txt(ld?.hiringOrganization?.name), gdzie = [ld?.jobLocation].flat().map(j => txt(j?.address?.addressLocality)).filter(Boolean);
  if (tytul) {
    const t = tytul.replace(/^Oferta pracy\s+/i, '').replace(/\s*[|•].*$/, ''), prz = t.split(', '), my = t.split(/\s+[-–]\s+/);
    if (/^Oferta pracy/i.test(tytul) && prz.length > 2) { stan ||= prz.slice(0, -2).join(', '); firma ||= prz.at(-2); if (!gdzie.length) gdzie = [prz.at(-1)]; }
    else if (my.length > 1) { stan ||= my.slice(0, -1).join(' – '); firma ||= my.at(-1); } else stan ||= t;
  }
  stan ||= pole(/^stanowisko/) || (wiersze[0]?.length < 90 && !/wymagan|poszukujemy|jestesmy/.test(fold(wiersze[0])) ? wiersze[0].replace(/:$/, '') : '');
  if (!gdzie.length) { const p = pole(/^(?:miejsce pracy|lokalizacja|location)/); if (p) gdzie = [p]; }
  const bs = ld?.baseSalary, bv = bs?.value, kw = n => Number(n).toLocaleString('pl-PL'), JED = { MONTH: '/ mies.', HOUR: '/ godz.', YEAR: '/ rok', DAY: '/ dzień' };
  let placa = bv && (bv.minValue || bv.value) && +(bv.minValue || bv.value) ? `${kw(bv.minValue || bv.value)}${bv.maxValue && bv.maxValue !== bv.minValue ? '–' + kw(bv.maxValue) : ''} ${txt(bs.currency).replace('PLN', 'zł')} ${JED[bv.unitText] || ''}`.trim() : '';
  // stawkę pokazujemy tylko wtedy, gdy obok liczby stoi waluta
  if (!placa) placa = (tekst.match(/(?:od |do )?\d[\d \u00a0.,]*(?:\s*[-–]\s*\d[\d \u00a0.,]*)?\s*(?:zł|PLN|EUR|USD)(?:\s*(?:\/|na|za|per)\s*(?:h|godz\w*|mies\w*|month|hour)\.?)?(?:\s*(?:brutto|netto))?/i) || [''])[0].trim();
  const tryb = [[/hybryd|\bhybrid\b/, 'hybrydowo'], [/stacjonarn|w siedzibie|on-?site|^office$/m, 'stacjonarnie'], [/praca zdalna|w pelni zdaln|100% zdaln|fully remote|^remote$/m, 'zdalnie']].find(([r]) => r.test(f));
  const zr = f + ' ' + fold([ld?.employmentType].flat().map(txt).join(' ')), um = UM.filter(([, r]) => r.test(zr)).map(([n]) => n), d = ld?.validThrough && new Date(ld.validThrough);
  const doKiedy = d && !isNaN(d) ? d.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }) + (d < new Date() ? ' (termin minął)' : '') : '';
  return { stanowisko: stan, pola: [['Firma', firma], ['Miejsce', [...new Set(gdzie)].slice(0, 3).join(', ')], ['Tryb', tryb?.[1]], ['Umowa', um.join(', ')], ['Stawka', placa], ['Ważne do', doKiedy]].filter(([, v]) => v),
    zadania: sekcja(tekst, 'zadania').slice(0, 4).map(t => skroc(t)), oferta: sekcja(tekst, 'oferta').slice(0, 4).map(t => skroc(t, 80)),
    zadaniaPelne: sekcja(tekst, 'zadania').slice(0, 25), ofertaPelna: [...new Set(sekcja(tekst, 'oferta'))].slice(0, 20) };
}
/** Gdy strona pokazała mało treści, a dane strukturalne mają pełny opis. */
export function opisZeStruktury(ld) {
  if (typeof ld?.description !== 'string') return '';
  const d = new DOMParser().parseFromString(/&lt;/.test(ld.description) && !/<\w/.test(ld.description) ? new DOMParser().parseFromString(ld.description, 'text/html').documentElement.textContent : ld.description, 'text/html');
  d.querySelectorAll('h1,h2,h3,h4').forEach(e => e.prepend('\n# ')); d.querySelectorAll('li').forEach(e => e.prepend('\n- ')); d.querySelectorAll('p,br,div,ul').forEach(e => e.append('\n'));
  return d.body.textContent.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
}
