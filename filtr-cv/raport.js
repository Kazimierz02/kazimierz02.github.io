// Raport końcowy na ekranie. Dane bierze z zestaw() (zestawienie.js), ten sam zestaw trafia do PDF.
import { wykres } from './wykres.js?v=10';
const el = (tag, wl = {}, ...dz) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(wl)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...dz.flat(Infinity).filter(d => d != null)); return e; };
const kr = (t, n = 90) => t.length > n ? t.slice(0, n - 2) + '…' : t;
const znak = (v, opis) => el('span', { className: 'znak ' + (v >= 1 ? 'pelny' : v > 0 ? 'pol' : 'pusty'), role: 'img', 'aria-label': opis });
const sekcja = (t, ...dz) => el('section', {}, el('h2', { textContent: t }), ...dz);
const przewijana = (opis, ...dz) => el('div', { className: 'szeroka', tabIndex: 0, role: 'region', 'aria-label': opis }, el('table', {}, ...dz));

export function pokazZestawienie(d, W) {
  const wiele = d.n > 1, nr = d.osoby.map(o => el('th', { scope: 'col', textContent: 'Nr ' + o.nr, title: o.nazwa }));
  const glowa = t => el('thead', {}, el('tr', {}, el('th', { scope: 'col', textContent: t }), nr.map(x => x.cloneNode(true))));
  const grupa = (t, l) => l.length ? el('tbody', {}, el('tr', { className: 'grupa' }, el('th', { scope: 'rowgroup', textContent: t, colSpan: d.n + 1 })), l.map(s => el('tr', {}, el('th', { scope: 'row', textContent: s.nazwa }), s.ma.map(m => el('td', {}, znak(m ? 1 : 0, m ? 'jest w CV' : 'nie ma w CV')))))) : null;
  const zwoje = el('div', { className: 'profile' }, d.osoby.map((o, i) => profil(o, W, !i)));
  return [
    el('header', {}, el('h2', { textContent: d.stanowisko || 'Raport z rekrutacji' }), el('p', { className: 'szary', textContent: [...d.pola.filter(([k]) => ['Firma', 'Miejsce'].includes(k)).map(([, v]) => v), d.data, `kandydaci: ${d.n}`, `średni score: ${d.srednia}`].join(', ') })),
    sekcja('Rekomendacja', d.wnioski.map(t => el('p', { textContent: t }))),
    sekcja('Lista telefonów', el('ol', { className: 'telefony' }, d.osoby.map(o => el('li', {},
      el('div', { className: 'tyt' }, el('h3', { textContent: `${o.m}. ${o.nazwa}` }), el('b', { textContent: o.wynik, 'aria-label': `${o.wynik} na 100` })),
      el('p', { className: o.werdykt.typ === 'czesc' ? '' : 't-' + o.werdykt.typ, textContent: `${o.plan}. ${o.werdykt.tekst}.` }),
      el('p', { className: 'szary', textContent: `${o.imie ? `Kandydat ${o.nr}. ` : ''}Must have: ${o.musi}. Staż: ${o.fakty.staz}.` }),
      d.kontakty ? el('div', { className: 'kontakt' }, o.telLink ? el('a', { className: 'btn glowny', href: 'tel:' + o.telLink, textContent: 'Zadzwoń ' + o.tel }) : el('p', { className: 'blad', textContent: 'W CV nie ma telefonu.' }), o.mail ? el('a', { href: 'mailto:' + o.mail, textContent: o.mail }) : null) : null)))),
    wiele ? sekcja('Wymagania z oferty', el('p', { className: 'szary', textContent: 'Zgodność w procentach. Kolumny są ułożone od najwyższego score.' }), przewijana('Wymagania i kandydaci', glowa('Wymaganie'), el('tbody', {}, d.wymagania.map(w => el('tr', {}, el('th', { scope: 'row' }, kr(w.tekst), el('small', { textContent: w.rodzaj === 'musi' ? 'Must have' : 'Nice to have' })), w.v.map(v => el('td', { className: v >= 1 ? 'lepszy' : v ? '' : 't-nie' }, el('span', { textContent: Math.round(v * 100) })))))), el('tfoot', {}, el('tr', {}, el('th', { scope: 'row', textContent: 'Score' }), d.osoby.map(o => el('td', { textContent: o.wynik })))))) : null,
    wiele && d.umiej.length ? sekcja('Konkretne umiejętności', el('p', { className: 'legenda2' }, znak(1, ''), ' jest w CV ', znak(0, ''), ' nie ma w CV'), przewijana('Umiejętności i kandydaci', glowa('Umiejętność'), ...[grupa('Z oferty', d.umiej.filter(s => s.zOferty)), grupa('Dodatkowe, u co najmniej dwóch osób', d.umiej.filter(s => !s.zOferty && s.ile > 1))].filter(Boolean)),
      d.wyjatkowe.length ? el('h3', { textContent: 'Ma to tylko jedna osoba' }) : null, d.wyjatkowe.length ? el('dl', { className: 'pary' }, d.wyjatkowe.map(x => [el('dt', { textContent: x.o.nazwa }), el('dd', { textContent: x.l.join(', ') })])) : null) : null,
    wiele ? sekcja('Staż, wykształcenie, języki', przewijana('Fakty o kandydatach', el('thead', {}, el('tr', {}, ['Kandydat', 'Staż', 'Studia', 'Języki', 'Prawo jazdy'].map(t => el('th', { scope: 'col', textContent: t })))), el('tbody', { className: 'fakty' }, d.osoby.map(o => el('tr', {}, el('th', { scope: 'row', textContent: o.nazwa }), [o.fakty.staz, o.fakty.edukacja, o.fakty.jezyki.join(', ') || 'brak w CV', o.fakty.prawko ? (o.fakty.prawko === 'tak' ? 'tak' : 'kat. ' + o.fakty.prawko) : 'brak w CV'].map(t => el('td', { textContent: t }))))))) : null,
    wiele ? sekcja('Score na wykresach', el('h3', { textContent: 'Cała oferta' }), wykres(d.osoby.map(o => ({ v: o.wynik, podpis: 'Nr ' + o.nr, zly: o.werdykt.typ === 'nie' })), { szer: W, wys: 120, jedn: '', opis: 'Score kandydatów' }), d.kategorie.flatMap(c => [el('h3', { textContent: c.nazwa }), wykres(c.v.map((v, i) => ({ v, podpis: 'Nr ' + d.osoby[i].nr, zly: v < 50 })), { szer: W, wys: 80, opis: c.nazwa })])) : null,
    wiele ? sekcja('Co dzieli kolejne miejsca', el('ol', { className: 'poz' }, d.roznice.map(r => el('li', { style: 'grid-template-columns:minmax(0,1fr)' }, el('h3', { textContent: r.pkt ? `${r.a.nazwa} i ${r.b.nazwa}: różnica ${r.pkt} pkt` : `${r.a.nazwa} i ${r.b.nazwa}: remis` }), el('dl', { className: 'pary' }, [[r.a.nazwa, r.atutyA], [r.b.nazwa, r.atutyB], ['Wspólny gap', r.obaBrak]].filter(([, l], i) => i < 2 || l.length).map(([t, l]) => [el('dt', { textContent: t }), el('dd', { textContent: l.join('; ') || 'brak przewagi' })])))))) : null,
    sekcja(wiele ? 'Karty kandydatów' : 'Karta kandydata', zwoje),
    sekcja('Jak czytać ten raport', el('p', { textContent: 'Score powstał z samego tekstu CV: must have waży 3, nice to have 1. Umiejętność, której ktoś nie wpisał, wygląda tu jak brak, dlatego przy każdej osobie są pytania na call. Decyzję podejmuje człowiek.' }), d.kontakty ? el('p', { textContent: 'Raport zawiera imiona i telefony. Udostępniaj go tylko osobom z tej rekrutacji i usuń po jej zakończeniu.' }) : null)
  ].filter(Boolean);
}
function profil(o, W, otw) {
  const f = o.fakty, w = Math.max(220, W - 2);
  return el('details', { open: otw }, el('summary', {}, el('span', { textContent: o.nazwa }), el('b', { textContent: o.wynik })), el('div', {},
    el('p', { textContent: o.u.wstep }),
    el('dl', { className: 'pary' }, [['Staż', f.staz], ['Wykształcenie', f.edukacjaZ || f.edukacja], ['Języki', f.jezyki.join(', ') || 'brak w CV'], ['Umiejętności', o.skille.map(s => s.nazwa).join(', ') || 'brak w CV']].map(([t, x]) => [el('dt', { textContent: t }), el('dd', { textContent: x })])),
    o.linia.length > 1 ? wykres(o.linia.map((x, i) => ({ v: x.v * 100, podpis: String(i + 1), zly: x.v < 1 })), { szer: w, wys: 90, opis: 'Wymagania po kolei' }) : null,
    el('ol', { className: 'ocena' }, o.linia.map((x, i) => { const s = o.u.straty.find(y => y.o === x); return el('li', {}, el('div', { className: 'tyt' }, el('span', { textContent: `${i + 1}. ${x.w.tekst}` }), s ? el('b', { className: 't-nie', textContent: '−' + s.pkt }) : el('b', { className: 't-tak', textContent: 'OK' })), s ? el('p', { className: 'szary', textContent: s.dlaczego }) : null, (x.dowody || []).slice(0, 1).map(t => el('p', { className: 'dowod' }, 'W CV: ', el('mark', { textContent: kr(t.replace(/^[•\-–]\s*/, ''), 150) })))); })),
    el('h3', { textContent: 'Pytania na call' }), el('ul', { className: 'pytania' }, o.pytania.map(t => el('li', { textContent: t })))));
}
