import { otworz, zapiszPdf, Blad } from './czytaj.js?v=16';
import { wymagania, rozloz, przygotuj, ranking, uzasadnij, porownaj } from './dopasuj.js?v=16';
import { pobierz, podsumuj, opisZeStruktury, adresZ, BladLinku } from './ogloszenie.js?v=16';
import { wykres, wykresDwoch, licznik, rozkrec } from './wykres.js?v=16';
import { odpowiedz } from './czat.js?v=16';
import { rysujOferte } from './podglad.js?v=16';
import { RODZAJE, domyslna, wiadomosc } from './wiadomosci.js?v=16';
import { znajdzKontakt } from './kontakt.js?v=16';
import { zestaw } from './zestawienie.js?v=16';
import { pokazZestawienie } from './raport.js?v=16';
import { znajdzDane } from '../zamazywarka/dane.js?v=16';
import { szukajTwarzy, zamaz, przytnij } from '../zamazywarka/silnik.js?v=16';
const $ = id => document.getElementById(id);
const el = (tag, wl = {}, ...dz) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(wl)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...dz.filter(d => d != null)); return e; };
const spokojnie = () => matchMedia('(prefers-reduced-motion: reduce)').matches, czekaj = ms => new Promise(r => setTimeout(r, ms));
const doWidoku = e => e.scrollIntoView({ block: 'start', behavior: spokojnie() ? 'auto' : 'smooth' });
let wym = [], kand = [], licznikCv = 0, kolejka = Promise.resolve(), czeka = 0, otwarty = null, sesja = 0;

// ---------- oferta ----------
let zegar, zrodloOgl = null, proba = 0;
const stanOferty = (t, k = 'szary') => { $('ogl-stan').textContent = t; $('ogl-stan').className = k; $('ogl-stan').hidden = !t; };
$('ogloszenie').addEventListener('input', () => {
  const t = $('ogloszenie').value.trim();
  if (/^https?:\/\/\S+$/.test(t) && adresZ(t)) { $('ogloszenie').value = ''; $('link').value = t; $('tresc-ogl').open = false; return zLinku(); }
  if (!t) zrodloOgl = null; proba++; clearTimeout(zegar); zegar = setTimeout(analizuj, 500);
});
$('link-form').addEventListener('submit', e => { e.preventDefault(); zLinku(); });
async function zLinku() {
  const nr = ++proba; $('link').blur(); stanOferty('Czytam ofertę, to może potrwać pół minuty…', 'szary praca');
  try {
    const d = await pobierz($('link').value); if (nr !== proba) return;
    const op = opisZeStruktury(d.ld); if (op.length > 200 && !wymagania(d.tekst).length) d.tekst = op;
    if (d.tekst.length < 150) throw new BladLinku('Pod tym linkiem nie ma treści oferty. Skopiuj ją i wklej niżej.');
    d.adres = adresZ($('link').value) || ''; zrodloOgl = d; $('ogloszenie').value = d.tekst; $('tresc-ogl').open = false; analizuj();
  } catch (e) { if (nr !== proba) return; console.error(e); $('tresc-ogl').open = true; stanOferty(e instanceof BladLinku ? e.message : 'Nie udało się odczytać tej oferty. Wklej jej treść.', 'blad'); }
}
$('ogl-plik').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const nr = ++proba; zrodloOgl = null; stanOferty('Czytam ofertę…', 'szary praca');
  try { const d = await otworz(f); if (nr !== proba) return; $('ogloszenie').value = d.strony.flatMap(s => s.linie).map(l => l.words.map(w => w.text).join(' ')).join('\n'); $('tresc-ogl').open = false; analizuj(); }
  catch (x) { console.error(x); stanOferty(x instanceof Blad ? x.message : 'Nie udało się odczytać oferty. Wklej tekst.', 'blad'); }
});
function analizuj() {
  const tekst = $('ogloszenie').value.trim(); wym = wymagania(tekst); pokazWymagania();
  const jest = tekst.length > 20, p = jest ? podsumuj({ tekst, tytul: zrodloOgl?.tytul, ld: zrodloOgl?.ld }) : null;
  oferta = p; adresOferty = p && zrodloOgl?.adres || '';
  stanOferty(!jest ? '' : wym.length ? `Znalazłem wymagania: ${wym.filter(w => w.rodzaj !== 'pomin').length}.${kand.length ? '' : ' Teraz wrzuć CV.'}` : 'Nie widzę tu wymagań. Dodaj je ręcznie albo sprawdź, czy to jedna oferta.', jest && !wym.length ? 'blad' : 'szary');
  if (jest && !wym.length) $('wymagania-sekcja').open = true;
  odswiez(true);
}
// ---------- mini podgląd oferty: przy ofercie, przy wczytywaniu CV i nad scoringiem ----------
let oferta = null, adresOferty = '';
function pokazOferte(wyn) {
  const jestWyn = document.body.classList.contains('wyniki'), box = $(jestWyn ? 'mini-wyniki' : czeka ? 'mini-scena' : 'mini-oferta'), stary = document.querySelector('.mini'), byl = stary?.parentElement === box ? stary.open : null;
  document.querySelectorAll('.mini').forEach(x => x.remove()); if (!oferta || !(oferta.stanowisko || oferta.pola.length || wym.length)) return;
  const pokrycie = jestWyn && wyn?.length > 1 ? new Map(wyn[0].linia.map((o, i) => [o.w.tekst, [wyn.filter(r => r.linia[i].v >= 1).length, wyn.length]])) : null;
  box.append(rysujOferte(oferta, wym, { pokrycie, adres: adresOferty, otwarta: byl ?? !jestWyn }));
}
/** Droga: oferta, CV, scoring. */
function pokazKroki() { const k = [wym.length > 0, dobre().length > 0 && !czeka, false], teraz = k.indexOf(false); [...$('kroki').children].forEach((li, i) => { li.className = k[i] ? 'zrobione' : i === teraz ? 'teraz' : ''; i === teraz ? li.setAttribute('aria-current', 'step') : li.removeAttribute('aria-current'); }); }
/** Dziesięć miejsc na CV: wczytane, czytane i wolne. */
function pokazMiejsca() {
  const l = [...kand].sort((a, b) => a.nr - b.nr).map(k => ({ k })), ile = Math.max(0, LIMIT - dobre().length); for (let i = 0; i < Math.min(czeka, ile); i++) l.push({ czyta: true }); while (l.filter(x => !x.k?.blad).length < LIMIT) l.push({});
  $('miejsca').replaceChildren(...l.map(({ k, czyta }) => {
    if (!k) return el('li', { className: czyta ? 'czyta' : '' });
    if (k.blad) return el('li', { className: 'zly', textContent: '!', title: k.blad });
    const b = el('button', { type: 'button', textContent: k.nr, 'aria-label': `Pokaż ${k.nazwa}` }); b.disabled = !document.body.classList.contains('wyniki'); b.addEventListener('click', () => wybierz(k)); return el('li', { className: 'jest' }, b);
  }));
}
const opis = w => { const r = rozloz(w.tekst); return r.chronione ? 'Pominięte: tego nie wolno brać pod uwagę w rekrutacji.' : r.miekkie ? 'Do oceny na rozmowie, nie wpływa na wynik.' : 'Szukam: ' + [...r.el.filter(e => e.typ !== 'slownik').map(e => e.nazwa), r.el.filter(e => e.typ === 'slownik').map(e => e.nazwa).join(r.albo ? ' lub ' : ', ')].filter(Boolean).join(', '); };
const wysokosci = () => $('wymagania').querySelectorAll('textarea').forEach(p => { p.style.height = 'auto'; p.style.height = p.scrollHeight + 3 + 'px'; });
$('wymagania-sekcja').addEventListener('toggle', wysokosci);
function pokazWymagania() {
  $('wymagania').replaceChildren(...wym.map(w => {
    const op = el('p', { className: 'szary', textContent: opis(w) }), pole = el('textarea', { value: w.tekst, rows: 1, 'aria-label': 'Treść wymagania' });
    pole.addEventListener('input', () => { w.tekst = pole.value; op.textContent = opis(w); wysokosci(); clearTimeout(zegar); zegar = setTimeout(odswiez, 500); });
    const wybor = el('select', { 'aria-label': 'Ważność' }, ...[['musi', 'Must have'], ['mile', 'Nice to have'], ['pomin', 'Pomiń']].map(([v, t]) => el('option', { value: v, textContent: t, selected: v === w.rodzaj })));
    wybor.disabled = !!w.chronione; wybor.addEventListener('change', () => { w.rodzaj = wybor.value; odswiez(); });
    return el('li', {}, pole, wybor, op);
  }));
  $('wymagania-sekcja').hidden = $('ogloszenie').value.trim().length <= 20 && !wym.length; $('ile-wym').textContent = wym.length; wysokosci();
}
$('dodaj').addEventListener('click', () => { wym.push({ tekst: '', rodzaj: 'musi' }); pokazWymagania(); $('wymagania').lastElementChild.querySelector('textarea').focus(); });

// ---------- wczytanie CV ----------
let partia = 0;
const KROK = 1e5;                          // przesunięcie stron, żeby wiersze różnych stron się nie mieszały
const LIMIT = 10, dobre = () => kand.filter(k => !k.blad);
function infoCv(pominiete = 0) {
  const n = dobre().length + czeka; $('cv-info').className = pominiete ? 'blad' : 'szary';
  $('cv-info').textContent = pominiete ? `Limit to ${LIMIT} CV naraz. Nie weszło: ${pominiete}. Usuń kogoś, żeby zwolnić miejsce.` : n ? `Wczytane CV: ${n} z ${LIMIT}.` : 'PDF, Word, zdjęcie lub skan. Pliki zostają na tym urządzeniu.';
  pokazMiejsca(); $('dorzuc').textContent = n >= LIMIT ? `Komplet ${LIMIT}/${LIMIT}` : `Dorzuć CV (${n}/${LIMIT})`;
}
function wczytajPliki(wszystkie) {
  if (!wszystkie.length) return; const pliki = wszystkie.slice(0, Math.max(0, LIMIT - dobre().length - czeka)), poza = wszystkie.length - pliki.length;
  if (poza) { infoCv(poza); if (!pliki.length) { $('dorzuc').textContent = `Limit ${LIMIT} CV`; return; } }
  const s = sesja; $('scena').hidden = false; if (!czeka) { stanSceny('Otwieram CV…', true); requestAnimationFrame(() => doWidoku($('scena'))); }
  for (const f of pliki) { czeka++; partia++; kolejka = kolejka.then(() => s === sesja ? wczytaj(f, s) : null); }
  infoCv(poza); pokazOferte(); pokazKroki();
}
async function wczytaj(plik, s) {
  const k = { nr: ++licznikCv, plik, nazwa: 'Kandydat ' + licznikCv };
  stanSceny(czeka > 1 ? `Czytam CV, w kolejce: ${czeka}` : 'Czytam CV…', true);
  try {
    k.dok = await otworz(plik, c => pokazCzytanie(c));
    const linie = k.dok.strony.flatMap((s, nr) => s.linie.map(l => ({ nr, words: l.words.map(w => ({ ...w, y: w.y + nr * KROK })) })));
    const traf = znajdzDane(linie, { cv: true });
    k.kontakt = znajdzKontakt(linie, traf);
    k.cv = przygotuj(linie.map(l => l.words.filter(w => !traf.has(w)).map(w => w.text).join(' ')).filter(t => t.trim()));
    k.pola = k.dok.strony.map((s, nr) => linie.filter(l => l.nr === nr).flatMap(l => {
      const out = [];                      // sąsiednie słowa w jednym polu, żeby odstępy nie zdradzały ich długości
      l.words.forEach((w, i) => {
        if (!traf.has(w)) return; const y = w.y - nr * KROK, mx = w.h * .35, my = w.h * .2, p = { x: w.x - mx, y: y - my, w: w.w + 2 * mx, h: w.h + 2 * my, typ: 'dane' }, o = out.at(-1);
        if (o && traf.has(l.words[i - 1]) && Math.abs(o.y - p.y) < w.h * .5) { const x2 = p.x + p.w, y2 = Math.max(o.y + o.h, p.y + p.h); o.y = Math.min(o.y, p.y); o.w = x2 - o.x; o.h = y2 - o.y; } else out.push(p);
      });
      return out.map(p => przytnij(p, { width: s.w, height: s.h }));
    }));
    if (k.cv.znaki < 80) k.blad = 'Odczytałem za mało tekstu. Sprawdź to CV samodzielnie.';
    if (s !== sesja) return;
    if (k.cv.znaki < 80) k.blad = 'Odczytałem za mało tekstu. Sprawdź to CV samodzielnie.';
    await animujZamazanie(k, s);
  } catch (e) { console.error(e); k.blad = e instanceof Blad ? e.message : 'Nie udało się odczytać tego pliku. Sprawdź to CV samodzielnie.'; }
  if (s !== sesja) return;
  kand.push(k); czeka--; pokazMiejsca(); $('klisza').parentElement.classList.remove('czyta');
  if (k.blad && !czeka && !kand.some(x => !x.blad)) $('scena').hidden = !k.dok;
  if (k.blad) stanSceny('Tego CV nie udało się ocenić.');
  // jedno CV: jego raport; kilka naraz: najlepszy kandydat
  if (!czeka) { const wyn = wyniki(); if (wyn.length) otwarty = partia === 1 && !k.blad ? k : wyn[0].k; partia = 0; }
  if (!czeka) stanOferty(wym.length ? `Znalazłem wymagania: ${wym.filter(w => w.rodzaj !== 'pomin').length}.` : 'Wczytaj ofertę, żeby zobaczyć scoring.', wym.length ? 'szary' : 'blad');
  if (!czeka) { para = []; if ($('cv-info').className !== 'blad') infoCv(); } odswiez(!czeka); if (!czeka && wyniki().length && wym.length) { $('scena').hidden = true; doWidoku($('board')); }
}
$('cv').addEventListener('change', e => { wczytajPliki([...e.target.files]); e.target.value = ''; });
$('zdjecie').addEventListener('change', e => { wczytajPliki([...e.target.files]); e.target.value = ''; });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); wczytajPliki([...e.dataTransfer.files]); });

// ---------- podgląd: dane zamazują się na oczach ----------
const klisza = $('klisza'), stanSceny = (t, praca) => { $('scena-stan').textContent = t; $('scena-stan').className = praca ? 'praca' : ''; };
function pokazCzytanie(c) { klisza.width = c.width; klisza.height = c.height; klisza.getContext('2d').drawImage(c, 0, 0); if (klisza.parentElement.classList.toggle('czyta', true) && $('scena').getBoundingClientRect().top > 40) requestAnimationFrame(() => doWidoku($('scena'))); stanSceny('Czytam zdjęcie…', true); }
const miejsc = n => `${n} ${n === 1 ? 'miejsce' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'miejsca' : 'miejsc'}`;
async function dodajTwarze(k, nr, src) { if (k.twarze?.[nr] || !k.dok.strony[nr].zdjecia) return true; try { k.pola[nr].push(...await szukajTwarzy(src)); (k.twarze ??= [])[nr] = true; return true; } catch (e) { console.error(e); return false; } }
async function animujZamazanie(k, s) {
  const src = await k.dok.rysuj(0); if (s !== sesja) return; pokazCzytanie(src); stanSceny('Szukam danych…', true); await czekaj(60);
  const ok = await dodajTwarze(k, 0, src); if (s !== sesja) return;
  const pola = k.pola[0].filter(p => p.w > 0 && p.h > 0).sort((a, b) => a.y - b.y), gotowe = document.createElement('canvas'), g = klisza.getContext('2d'); gotowe.width = src.width; gotowe.height = src.height;
  const gg = gotowe.getContext('2d'); gg.drawImage(src, 0, 0); pola.forEach(p => zamaz(gg, src, p)); klisza.parentElement.classList.remove('czyta');
  const wstaw = p => { const x = Math.floor(p.x), y = Math.floor(p.y), w = Math.min(src.width - x, Math.ceil(p.w) + 2), h = Math.min(src.height - y, Math.ceil(p.h) + 2); g.drawImage(gotowe, x, y, w, h, x, y, w, h); };
  if (!spokojnie()) {
    stanSceny('Zamazuję dane…'); g.drawImage(src, 0, 0); await czekaj(czeka > 2 ? 150 : 500);
    const T = czeka > 2 ? 700 : 2300, t0 = performance.now(), gr = Math.max(3, src.width / 300);
    await new Promise(kon => { const klatka = t => {
      if (s !== sesja) return kon(); const f = Math.min(1, (t - t0) / T), y = f * src.height; g.drawImage(src, 0, 0); let ile = 0;
      for (const p of pola) if (p.y + p.h / 2 < y) { wstaw(p); ile++; if (y - p.y < src.height * .07) { g.strokeStyle = '#c22a17'; g.lineWidth = gr; g.strokeRect(p.x, p.y, p.w, p.h); } }
      if (f < 1) { g.fillStyle = '#1c4fc4'; g.fillRect(0, y, src.width, gr); } stanSceny(`Zamazuję dane: ${ile} z ${pola.length}`);
      f < 1 ? requestAnimationFrame(klatka) : kon();
    }; requestAnimationFrame(klatka); setTimeout(kon, T + 1500); });
  }
  if (s !== sesja) return; g.drawImage(gotowe, 0, 0); const tw = pola.filter(p => p.typ === 'twarz').length;
  stanSceny(`Zamazane: ${miejsc(pola.length)}${tw ? `, w tym twarze: ${tw}` : ''}.${ok ? '' : ' Twarzy nie udało się sprawdzić, zamaż je ręcznie.'}`);
}

// ---------- raport ----------
const wyniki = () => ranking(wym, kand.filter(k => !k.blad)), nazwa = k => k.jawny ? k.plik.name : k.nazwa;
let rysowanyDla = null;
function odswiez(druk) {
  pokazKroki(); if (czeka) return;       // raport wychodzi dopiero, gdy wszystkie CV są gotowe
  const wyn = wyniki(), zle = kand.filter(k => k.blad), sa = wyn.length && wyn[0].wynik !== null;
  if (!wyn.some(r => r.k === otwarty)) otwarty = wyn[0]?.k || null;
  $('zle').hidden = !zle.length; $('zle').replaceChildren(...zle.map(k => el('li', {}, el('strong', { textContent: k.plik.name + ': ' }), k.blad)));
  // po scoringu wyniki idą na górę, a oferta i dodawanie CV pod raport
  document.body.classList.toggle('wyniki', !!sa); sa ? $('wiadomosci').after($('arkusze')) : $('kroki').after($('arkusze'));
  $('board').hidden = $('druk-cale').hidden = $('wiadomosci').hidden = !sa; pokazOferte(wyn); pokazMiejsca(); $('porownanie').hidden = $('czat').hidden = !sa || wyn.length < 2; if (!sa) { rysowanyDla = null; zwinRaport(); $('raport-koncowy').hidden = true; return; }
  $('raport-koncowy').hidden = false; if (zlozony) zlozRaport(); // nowe CV lub poprawiona oferta odświeża gotowy raport
  $('scena').hidden = true; pokazKarty(wyn); if (wyn.length > 1) { pokazPorownanie(wyn); podpowiedzi(wyn); }
  pokazRaport(wyn.find(r => r.k === otwarty)); pokazWiadomosci(wyn);
  if (druk) { rozkrec($('board'), spokojnie()); rozkrec($('porownanie'), spokojnie()); drukuj(); }
  if (rysowanyDla !== otwarty) { rysowanyDla = otwarty; pokazStrony(); }
}
function drukuj() { const d = $('druk'); d.classList.remove('drukuj'); void d.offsetWidth; d.classList.add('drukuj'); }
function wybierz(k) { otwarty = k; odswiez(); drukuj(); doWidoku($('druk-cale')); }
function pokazKarty(wyn) {
  const lider = wyn.length > 1 && wyn[0].wynik > wyn[1].wynik && wyn[0].werdykt.typ !== 'nie';
  $('karty').replaceChildren(...wyn.map((r, i) => {
    const m = 1 + wyn.filter(x => x.wynik > r.wynik).length, top = lider && !i;
    const b = el('button', { type: 'button', className: 'papier karta' }, el('span', { className: 'miejsce' + (top ? ' top' : ''), textContent: wyn.length < 2 ? '' : top ? 'Top pick' : `Miejsce ${m}` }), licznik(r.wynik, { opis: 'Scoring ' + nazwa(r.k) }), el('strong', { textContent: nazwa(r.k) }), el('span', { className: r.werdykt.typ === 'czesc' ? '' : 't-' + r.werdykt.typ, textContent: r.werdykt.tekst }));
    b.setAttribute('aria-pressed', r.k === otwarty); b.addEventListener('click', () => wybierz(r.k)); return el('li', {}, b);
  }));
}

// ---------- head to head ----------
let para = [];
function pokazPorownanie(wyn) {
  const jest = nr => wyn.find(r => r.k.nr === nr); para = para.filter(jest); for (const r of wyn) if (para.length < 2 && !para.includes(r.k.nr)) para.push(r.k.nr);
  const [a, b] = para.map(jest), p = porownaj(a, b), poNr = [...wyn].sort((x, y) => x.k.nr - y.k.nr);
  for (const [id, r, inny] of [['porA', a, b], ['porB', b, a]]) $(id).replaceChildren(...poNr.map(x => el('option', { value: x.k.nr, textContent: nazwa(x.k), selected: x === r, disabled: x === inny })));
  $('licA').replaceChildren(licznik(a.wynik, { opis: nazwa(a.k) })); $('licB').replaceChildren(licznik(b.wynik, { klasa: 'b', opis: nazwa(b.k) }));
  const kat = a.kategorie.map((c, i) => [c, b.kategorie[i]]).filter(([c]) => c.n), cs = getComputedStyle($('porownanie').querySelector('.arkusz2')), W = $('porownanie').clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), kr = t => t.length > 90 ? t.slice(0, 88) + '…' : t;
  const kom = (v, inne) => { const t = el('td', { className: v > inne ? 'lepszy' : '' }, el('span', { textContent: Math.round(v * 100) + '%' })); return t; };
  $('por-tresc').replaceChildren(el('p', { className: 'werdykt2', textContent: p.tekst }),
    el('dl', {}, ...[[`Przewaga: ${nazwa(a.k)}`, p.atutyA], [`Przewaga: ${nazwa(b.k)}`, p.atutyB], ['Wspólny gap', p.obaBrak]].filter(([, l], i) => i < 2 || l.length).flatMap(([t, l]) => [el('dt', { textContent: t }), el('dd', { textContent: l.join(', ') || 'brak' })])),
    el('div', { className: 'legenda' }, el('span', {}, el('i'), nazwa(a.k)), el('span', {}, el('i', { className: 'b' }), nazwa(b.k))),
    wykresDwoch([{ nazwa: a.k.nazwa, klasa: 'a', v: kat.map(([c]) => c.wynik) }, { nazwa: b.k.nazwa, klasa: 'b', v: kat.map(([, c]) => c.wynik) }], kat.map(([c]) => c.nazwa.replace(' i narzędzia', '')), { szer: W, opis: 'Kategorie' }),
    el('table', {}, el('thead', {}, el('tr', {}, el('th', { textContent: 'Wymaganie' }), el('th', { textContent: 'Nr ' + a.k.nr }), el('th', { textContent: 'Nr ' + b.k.nr }))), el('tbody', {}, ...p.pary.map(x => el('tr', {}, el('th', { scope: 'row', textContent: kr(x.w.tekst) }), kom(x.a.v, x.b.v), kom(x.b.v, x.a.v))))));
}
for (const [id, i] of [['porA', 0], ['porB', 1]]) $(id).addEventListener('change', () => { para[i] = +$(id).value; pokazPorownanie(wyniki()); rozkrec($('porownanie'), spokojnie()); });

// ---------- czat ----------
let kontekst = {};
function podpowiedzi(wyn) {
  const nr = wyn.map(r => r.k.nr), ost = nr.at(-1);
  $('podpowiedzi').replaceChildren(...['Kto ma najlepszy fit?', `Porównaj ${nr[0]} i ${nr[1]}`, `Dlaczego ${ost} odpada?`, 'Kto ma najdłuższy staż?', `O co dopytać kandydata ${nr[0]}?`].map(t => { const b = el('button', { type: 'button', textContent: t }); b.addEventListener('click', () => zapytaj(t)); return b; }));
}
function zapytaj(t) {
  t = t.trim().slice(0, 300); if (!t) return; const o = odpowiedz(t, wyniki(), kontekst), box = $('rozmowa'), bot = el('div', { className: 'bot' }, el('p', { textContent: o.tekst }), o.punkty?.length ? el('ul', {}, ...o.punkty.map(x => el('li', { textContent: x }))) : null);
  const akcja = (n, f) => { const b = el('button', { type: 'button', className: 'link', textContent: n }); b.style.justifySelf = 'start'; b.addEventListener('click', f); bot.append(b); };
  if (o.porownaj) { para = [...o.porownaj]; pokazPorownanie(wyniki()); akcja('Pokaż zestawienie', () => { para = [...o.porownaj]; pokazPorownanie(wyniki()); doWidoku($('porownanie')); rozkrec($('porownanie'), spokojnie()); }); }
  else if (o.pokaz) akcja('Pokaż feedback', () => { const k = kand.find(x => x.nr === o.pokaz); if (k) wybierz(k); });
  box.append(el('div', { className: 'ja', textContent: t }), bot); box.scrollTop = box.scrollHeight;
}
$('czat-form').addEventListener('submit', e => { e.preventDefault(); zapytaj($('pytanie').value); $('pytanie').value = ''; });

// ---------- wiadomości do kandydatów ----------
let wiad = { nr: null, rodzaj: null, klucz: '' };
function pokazWiadomosci(wyn, wymus) {
  if (!wyn.some(r => r.k.nr === wiad.nr) || (!wymus && wiad.nr !== otwarty?.nr)) wiad = { nr: otwarty?.nr ?? wyn[0].k.nr, rodzaj: null, klucz: '' };
  const r = wyn.find(x => x.k.nr === wiad.nr), rodzaj = wiad.rodzaj || domyslna(r.werdykt.typ);
  $('wiad-kto').replaceChildren(...[...wyn].sort((a, b) => a.k.nr - b.k.nr).map(x => el('option', { value: x.k.nr, textContent: `${nazwa(x.k)}: ${x.wynik}, ${x.werdykt.tekst.toLowerCase()}`, selected: x === r })));
  $('wiad-rodzaj').replaceChildren(...RODZAJE.map(([v, t]) => { const b = el('button', { type: 'button', textContent: t }); b.setAttribute('aria-pressed', v === rodzaj); b.addEventListener('click', () => { wiad.rodzaj = v; pokazWiadomosci(wyniki(), true); }); return b; }));
  const klucz = [r.k.nr, rodzaj, r.wynik, oferta?.stanowisko].join('|'); if (klucz !== wiad.klucz) { // nie nadpisujemy tego, co ktoś już poprawił ręcznie
    wiad.klucz = klucz; const u = uzasadnij(r), atuty = [...new Set(u.plusy.flatMap(o => rozloz(o.w.tekst).el.filter(e => e.typ === 'slownik' || e.typ === 'jezyk').map(e => e.typ === 'jezyk' ? 'język ' + e.nazwa.split(' ')[0] : /^(?:Księg|Obsług|Sprzeda|Rekrut|Faktur|Kadry|Negocj|Magaz|Logist|Zakup|Produk|Raport|Zarządz|Admin|Analiz|Konta|Ewid|Drukar|Archiw|Naucz|Opieka|System|Sprzęt|Sieci|Wózki|Kasa)/.test(e.nazwa) ? e.nazwa[0].toLowerCase() + e.nazwa.slice(1) : e.nazwa)))], m = wiadomosc(rodzaj, { u, atuty, oferta: oferta || {} });
    $('wiad-temat').value = m.temat; $('wiad-tresc').value = m.tresc;
  }
  $('wiad-tresc').style.height = 'auto'; $('wiad-tresc').style.height = $('wiad-tresc').scrollHeight + 4 + 'px'; $('wiad-mail').textContent = r.k.kontakt?.mail ? 'Otwórz w poczcie' : 'Otwórz w poczcie (bez adresu)';
}
$('wiad-kto').addEventListener('change', () => { wiad = { nr: +$('wiad-kto').value, rodzaj: null, klucz: '' }; pokazWiadomosci(wyniki(), true); });
$('wiad-kopiuj').addEventListener('click', async () => { const b = $('wiad-kopiuj'); try { await navigator.clipboard.writeText($('wiad-tresc').value); b.textContent = 'Skopiowano'; } catch { b.textContent = 'Nie udało się'; } setTimeout(() => b.textContent = 'Kopiuj treść', 2000); });
$('wiad-mail').addEventListener('click', () => { const k = kand.find(x => x.nr === wiad.nr); location.href = `mailto:${encodeURIComponent(k?.kontakt?.mail || '').replace('%40', '@')}?subject=${encodeURIComponent($('wiad-temat').value)}&body=${encodeURIComponent($('wiad-tresc').value.replace(/\n/g, '\r\n'))}`; });

const punktyWym = o => [{ v: 100, podpis: 'Oferta' }, ...(o.skladowe.length > 1 && o.skladowe.length < 4 && !o.albo ? o.skladowe : [{ nazwa: 'W CV', v: o.v }]).map(x => ({ v: x.v * 100, podpis: x.nazwa, zly: x.v < 1 }))];
const rodzaj = o => o.w.rodzaj === 'musi' ? 'Must have' : 'Nice to have';
const dowody = o => (o.dowody || []).map(d => el('p', { className: 'dowod' }, 'W CV: ', el('mark', { textContent: d.length > 150 ? d.slice(0, 147) + '…' : d })));
function pokazRaport(r) {
  const u = uzasadnij(r), box = $('tresc-raportu'), cs = getComputedStyle($('raport')), W = $('raport').clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), male = innerWidth >= 760 ? 320 : W;
  let zostalo = 100; const zjazd = [{ v: 100, podpis: 'Start' }, ...u.straty.map((x, i) => ({ v: zostalo -= x.pkt, podpis: u.straty.length > 8 ? '' : i === u.straty.length - 1 ? 'Wynik' : String(i + 1), zly: true }))];
  const kat = r.kategorie.filter(c => c.n);
  box.replaceChildren(
    el('header', {}, el('p', { className: 'szary', textContent: nazwa(r.k) }),
      el('div', { className: 'werdykt' }, el('h2', { className: 't-' + r.werdykt.typ, textContent: r.werdykt.tekst }), el('p', { className: 'wynik', 'aria-label': `${r.wynik} na 100` }, String(r.wynik), el('small', { textContent: ' / 100' }))),
      el('p', { className: 'wstep', textContent: u.wstep })),
    ...[u.straty.length ? el('section', {}, el('h2', { textContent: 'Skąd ten score' }), wykres(zjazd, { szer: W, wys: 130, jedn: '', opis: 'Punkty po każdym braku' }),
      el('ol', { className: 'rachunek' }, el('li', {}, el('span', { textContent: 'Start' }), el('span', { textContent: '100' })), ...u.straty.map((x, i) => el('li', {}, el('span', { textContent: `${i + 1}. ${x.nazwa}` }), el('b', { className: 't-nie', textContent: `−${x.pkt}` }))), el('li', {}, el('span', { textContent: 'Suma' }), el('span', { textContent: String(r.wynik) })))) : null,
    u.straty.length ? el('section', {}, el('h2', { className: 't-nie', textContent: `Tu nie dowozi (${u.straty.length})` }), el('ol', { className: 'poz' }, ...u.straty.map(({ o, pkt, dlaczego }, i) => el('li', {},
      el('div', { className: 'tyt' }, el('h3', { textContent: `${i + 1}. ${o.w.tekst}` }), el('b', { className: 't-nie', textContent: `−${pkt}` })), el('p', { className: 'dlaczego', textContent: dlaczego }), ...dowody(o), el('p', { className: 'szary', textContent: `${rodzaj(o)}. Zgodność: ${Math.round(o.v * 100)}%.` }), wykres(punktyWym(o), { szer: male, wys: 70, opis: o.w.tekst }))))) : null,
    u.plusy.length ? el('section', {}, el('h2', { className: 't-tak', textContent: `Tu dowozi (${u.plusy.length})` }), el('ul', { className: 'poz' }, ...u.plusy.map(o => el('li', {}, el('h3', { textContent: o.w.tekst }), ...dowody(o), el('p', { className: 'szary', textContent: [rodzaj(o), ...o.uwagi.map(t => t[0].toUpperCase() + t.slice(1))].join('. ') + '.' }), wykres(punktyWym(o), { szer: male, wys: 70, opis: o.w.tekst }))))) : null,
    kat.length > 1 ? el('section', {}, el('h2', { textContent: 'Score w kategoriach' }), wykres(kat.map(c => ({ v: c.wynik, podpis: c.nazwa.replace(' i narzędzia', ''), zly: c.wynik < 100 })), { szer: W, wys: 130, opis: 'Kategorie' })) : null,
    u.rozmowa.length ? el('section', {}, el('h2', { textContent: 'Do domknięcia na callu' }), el('p', { textContent: 'Z CV tego nie widać, więc nie wpływa na score:' }), el('ul', {}, ...u.rozmowa.map(t => el('li', { textContent: '• ' + t })))) : null].filter(Boolean));
}
let szerOkna = innerWidth, zegar2;
addEventListener('resize', () => { if (innerWidth === szerOkna) return; szerOkna = innerWidth; clearTimeout(zegar2); zegar2 = setTimeout(() => odswiez(), 200); });
$('kopiuj').addEventListener('click', async () => {
  const r = wyniki().find(r => r.k === otwarty), u = uzasadnij(r);
  const t = [`${r.k.nazwa}: ${r.werdykt.tekst}, ${r.wynik}/100`, u.wstep, u.straty.length ? '\nTu nie dowozi:\n' + u.straty.map((x, i) => `${i + 1}. ${x.o.w.tekst} (−${x.pkt})\n   ${x.dlaczego}`).join('\n') : '', u.plusy.length ? '\nTu dowozi:\n' + u.plusy.map(o => '- ' + o.w.tekst).join('\n') : '', '\nScoring powstał z samego tekstu CV.'].filter(Boolean).join('\n');
  try { await navigator.clipboard.writeText(t); $('kopiuj').textContent = 'Skopiowano'; } catch { $('kopiuj').textContent = 'Nie udało się'; }
  setTimeout(() => $('kopiuj').textContent = 'Kopiuj raport', 2000);
});

// ---------- CV w raporcie ----------
const stanStron = (t, k = 'szary') => { $('str-stan').textContent = t; $('str-stan').className = k; };
let rys = 0;
async function pokazStrony() {
  const k = otwarty, nrRys = ++rys, box = $('strony'), stare = () => nrRys !== rys || otwarty !== k; kand.forEach(x => { if (x !== k) x.zrodla = null; });
  box.replaceChildren(); $('edytuj').setAttribute('aria-pressed', false); box.classList.remove('edycja'); $('jawne').textContent = k.jawny ? 'Ukryj dane' : 'Pokaż dane'; $('edytuj').disabled = !!k.jawny; $('pobierz').disabled = true; stanStron('Przygotowuję podgląd…', 'szary praca'); k.zrodla = [];
  try {
    let ok = true;
    for (let nr = 0; nr < k.dok.strony.length; nr++) {
      const src = await k.dok.rysuj(nr); if (stare()) return; ok = await dodajTwarze(k, nr, src) && ok; if (stare()) return;
      k.zrodla[nr] = src; const c = el('canvas', { width: src.width, height: src.height, 'aria-label': `Strona ${nr + 1}` }); box.append(c); rysuj(k, nr, c); dotyk(k, nr, c);
    }
    stanStron(ok ? [k.dok.uwaga, k.jawny ? 'Dane są widoczne.' : 'Sprawdź, czy wszystko jest zamazane.'].filter(Boolean).join(' ') : 'Nie udało się sprawdzić twarzy. Zamaż je przyciskiem „Popraw zamazanie”.', ok ? 'szary' : 'blad'); $('pobierz').disabled = !!k.jawny;
  } catch (e) { if (stare()) return; console.error(e); stanStron('Nie udało się pokazać tego CV.', 'blad'); }
}
const edycja = () => $('edytuj').getAttribute('aria-pressed') === 'true';
function rysuj(k, nr, c, nowe) {
  const g = c.getContext('2d'); g.drawImage(k.zrodla[nr], 0, 0); if (k.jawny) return;
  k.pola[nr].forEach(p => p.w > 0 && p.h > 0 && zamaz(g, k.zrodla[nr], p));
  if (edycja()) { const s = c.width / c.clientWidth; g.lineWidth = 2 * s; g.strokeStyle = '#c22a17'; [...k.pola[nr], ...(nowe ? [nowe] : [])].forEach(p => g.strokeRect(p.x, p.y, p.w, p.h)); }
}
const przerysuj = () => [...$('strony').children].forEach((c, i) => rysuj(otwarty, i, c));
function dotyk(k, nr, c) {
  let st = null; const pt = e => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) * c.width / r.width, y: (e.clientY - r.top) * c.height / r.height }; };
  const pr = (a, b) => przytnij({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y), typ: 'reczne' }, c);
  c.addEventListener('pointerdown', e => { if (edycja() && e.isPrimary) { st = pt(e); c.setPointerCapture(e.pointerId); } });
  c.addEventListener('pointermove', e => { if (st) rysuj(k, nr, c, pr(st, pt(e))); });
  c.addEventListener('pointercancel', () => { st = null; rysuj(k, nr, c); });
  c.addEventListener('pointerup', e => {
    if (!st) return; const q = pt(e), p = pr(st, q), s = c.width / c.clientWidth; st = null;
    if (Math.max(p.w, p.h) < 10 * s) { const t = k.pola[nr].filter(o => q.x > o.x - 6 * s && q.x < o.x + o.w + 6 * s && q.y > o.y - 6 * s && q.y < o.y + o.h + 6 * s).sort((a, b) => a.w * a.h - b.w * b.h)[0]; if (t) k.pola[nr] = k.pola[nr].filter(o => o !== t); }
    else if (Math.min(p.w, p.h) > 4 * s) k.pola[nr].push(p);
    rysuj(k, nr, c);
  });
}
$('edytuj').addEventListener('click', () => {
  const on = !edycja(); $('edytuj').setAttribute('aria-pressed', on); $('strony').classList.toggle('edycja', on); stanStron(on ? 'Przeciągnij po CV, aby zamazać. Stuknij pole, aby je usunąć. Wyłącz, aby przewijać.' : 'Sprawdź, czy wszystko jest zamazane.'); przerysuj();
});
$('jawne').addEventListener('click', () => { otwarty.jawny = !otwarty.jawny; rysowanyDla = null; odswiez(); });
$('usun').addEventListener('click', () => { kand = kand.filter(k => k !== otwarty); otwarty = null; if (!kand.length) $('scena').hidden = true; infoCv(); odswiez(true); doWidoku(kand.length ? $('board') : document.body); });
$('pobierz').addEventListener('click', async () => {
  if (edycja()) $('edytuj').click();
  const k = otwarty, blob = await zapiszPdf([...$('strony').children]), plik = new File([blob], `kandydat-${k.nr}-zamazane.pdf`, { type: 'application/pdf' });
  zapiszPlik(plik);
});
// ---------- raport końcowy ----------
let zlozony = false, plikRaportu = null, nrRaportu = 0;
const stanRaportu = (t, k = 'szary') => { $('rk-stan').textContent = t; $('rk-stan').className = k; };
function zwinRaport() { zlozony = false; plikRaportu = null; nrRaportu++; $('rk-tresc').replaceChildren(); $('rk-arkusz').hidden = true; $('rk-zapisz').hidden = true; $('rk-generuj').hidden = false; stanRaportu(''); }
async function zlozRaport() {
  const nr = ++nrRaportu, wyn = wyniki(), tekst = $('ogloszenie').value.trim(), dane = podsumuj({ tekst, tytul: zrodloOgl?.tytul, ld: zrodloOgl?.ld });
  const d = zestaw(wyn, { oferta: dane, kontakty: $('rk-kontakty').checked }); zlozony = true; plikRaportu = null;
  $('rk-arkusz').hidden = false; $('rk-generuj').hidden = true; $('rk-zapisz').hidden = false; $('rk-zapisz').disabled = true;
  const cs = getComputedStyle($('rk-arkusz')), W = $('rk-arkusz').clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), otwarte = [...$('rk-tresc').querySelectorAll('details')].map(x => x.open);
  $('rk-tresc').replaceChildren(...pokazZestawienie(d, W)); const karty = [...$('rk-tresc').querySelectorAll('details')]; if (otwarte.length === karty.length) karty.forEach((x, i) => { x.open = otwarte[i]; });
  // PDF powstaje od razu, żeby przycisk zapisu działał bez czekania (iPhone wymaga reakcji zaraz po stuknięciu)
  stanRaportu('Składam PDF…', 'szary praca');
  try { const { raportPdf } = await import('./raport-pdf.js?v=16'), f = await raportPdf(d); if (nr !== nrRaportu) return; plikRaportu = f; $('rk-zapisz').disabled = false; stanRaportu(d.kontakty ? 'Raport gotowy. Są w nim imiona i telefony, więc uważaj, komu go wysyłasz.' : 'Raport gotowy, bez imion i telefonów.'); }
  catch (e) { if (nr !== nrRaportu) return; console.error(e); stanRaportu('Raport jest na ekranie, ale nie udało się zrobić PDF. Odśwież stronę i spróbuj ponownie.', 'blad'); }
}
$('rk-generuj').addEventListener('click', () => { zlozRaport(); doWidoku($('raport-koncowy')); });
$('rk-kontakty').addEventListener('change', () => { if (zlozony) zlozRaport(); });
$('do-raportu').addEventListener('click', () => { if (!zlozony) zlozRaport(); doWidoku($('raport-koncowy')); });
async function zapiszPlik(plik) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [plik] })) try { await navigator.share({ files: [plik] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  const a = el('a', { href: URL.createObjectURL(plik), download: plik.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
$('rk-zapisz').addEventListener('click', () => plikRaportu && zapiszPlik(plikRaportu));
function odNowa() { $('rk-kontakty').checked = true; sesja++; proba++; czeka = partia = 0; kand = []; wym = []; otwarty = null; licznikCv = 0; para = []; kontekst = {}; $('rozmowa').replaceChildren(); zrodloOgl = null; $('ogloszenie').value = $('link').value = ''; $('scena').hidden = true; $('tresc-ogl').open = $('wymagania-sekcja').open = false; analizuj(); infoCv(); }
$('wyczysc').addEventListener('click', () => { odNowa(); scrollTo(0, 0); });
$('przyklad').addEventListener('click', async () => {
  odNowa(); const p = await import('./przyklad.js?v=16'); $('ogloszenie').value = p.OGLOSZENIE; analizuj();
  wczytajPliki(p.CV.map((t, i) => new File([t], `przyklad-${i + 1}.txt`, { type: 'text/plain' })));
});
infoCv(); pokazKroki();
