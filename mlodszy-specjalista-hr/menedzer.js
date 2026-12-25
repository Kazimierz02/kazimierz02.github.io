// Ekran dla hiring managera: trzy najlepsze osoby bez imion, telefonów i cytatów z CV.
import { el, kr } from './dom.js?v=18';
import { wykres, licznik, rozkrec } from './wykres.js?v=18';
import { uzasadnij, fakty } from './dopasuj.js?v=18';
export function najlepsi(wyn) { return wyn.filter(r => r.k.rozmowa?.status !== 'odpada').slice(0, 3); }
export function pokazMenedzerowi(okno, wyn, { oferta, spokojnie }) {
  const l = najlepsi(wyn), pole = Object.fromEntries(oferta?.pola || []), tresc = okno.querySelector('.men-tresc');
  const os = l.map((r, i) => { const u = uzasadnij(r), f = fakty(r.k.cv), gniazdo = el('div', { className: 'men-wykres' }), lista = (t, x, klasa) => x.length ? [el('h4', { textContent: t }), el('ul', { className: klasa }, x.map(q => el('li', { textContent: q })))] : null;
    return el('li', { className: 'papier' }, el('div', { className: 'men-gora' }, el('div', {}, el('p', { className: 'miejsce' + (!i && l.length > 1 && r.wynik > l[1].wynik ? ' top' : ''), textContent: `Miejsce ${1 + l.filter(x => x.wynik > r.wynik).length}` }), el('h3', { textContent: 'Kandydat ' + r.k.nr }), el('p', { className: r.werdykt.typ === 'czesc' ? '' : 't-' + r.werdykt.typ, textContent: r.werdykt.tekst })), licznik(r.wynik, { opis: 'Scoring' })),
      el('p', { className: 'men-fakty', textContent: [`Staż ${f.staz}`, `wykształcenie: ${f.edukacja}`, f.jezyki.join(', ')].filter(Boolean).join(', ') + '.' }), r.k.rozmowa?.ocena ? el('p', { className: 'men-ocena', textContent: `Ocena po rozmowie: ${r.k.rozmowa.ocena} na 5` }) : null,
      gniazdo, lista('Mocne strony', u.plusy.slice(0, 4).map(o => kr(o.w.tekst, 90)), 'plusy'), lista('Do wyjaśnienia', u.straty.slice(0, 3).map(x => kr(x.nazwa, 90)), 'minusy')); });
  tresc.replaceChildren(el('header', {}, el('h2', { id: 'men-tyt', textContent: oferta?.stanowisko || 'Shortlista' }), el('p', { textContent: [[pole.Firma, pole.Miejsce].filter(Boolean).join(', '), `${l.length === 1 ? 'Jedna osoba' : l.length === 2 ? 'Dwie najlepsze osoby' : 'Trzy najlepsze osoby'} z ${wyn.length}`].filter(Boolean).join('. ') + '.' })), el('ol', { className: 'men-lista' }, os), el('p', { className: 'men-nota', textContent: 'Score powstał z samego tekstu CV. Decyzję podejmuje człowiek.' }));
  okno.showModal(); okno.scrollTop = 0;
  const rysuj = () => l.forEach((r, i) => { const g = os[i].querySelector('.men-wykres'), kat = r.kategorie.filter(c => c.n); g.replaceChildren(); if (kat.length > 1) g.append(wykres(kat.map(c => ({ v: c.wynik, podpis: c.nazwa.replace(' i narzędzia', ''), zly: c.wynik < 50 })), { szer: Math.floor(g.clientWidth), wys: 80, opis: 'Kategorie' })); });
  rysuj(); rozkrec(okno, spokojnie); return rysuj;
}
