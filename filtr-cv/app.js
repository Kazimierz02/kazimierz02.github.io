import { otworz, zapiszPdf, Blad } from './czytaj.js?v=8';
import { wymagania, rozloz, przygotuj, ranking, uzasadnij } from './dopasuj.js?v=8';
import { pobierz, podsumuj, opisZeStruktury, adresZ, BladLinku } from './ogloszenie.js?v=8';
import { wykres } from './wykres.js?v=8';
import { znajdzDane } from '../zamazywarka/dane.js?v=8';
import { szukajTwarzy, zamaz, przytnij } from '../zamazywarka/silnik.js?v=8';
const $ = id => document.getElementById(id);
const el = (tag, wl = {}, ...dz) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(wl)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...dz.filter(d => d != null)); return e; };
const spokojnie = () => matchMedia('(prefers-reduced-motion: reduce)').matches, czekaj = ms => new Promise(r => setTimeout(r, ms));
const doWidoku = e => e.scrollIntoView({ block: 'start', behavior: spokojnie() ? 'auto' : 'smooth' });
let wym = [], kand = [], licznik = 0, kolejka = Promise.resolve(), czeka = 0, otwarty = null, sesja = 0;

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
    zrodloOgl = d; $('ogloszenie').value = d.tekst; $('tresc-ogl').open = false; analizuj();
  } catch (e) { if (nr !== proba) return; console.error(e); $('tresc-ogl').open = true; stanOferty(e instanceof BladLinku ? e.message : 'Nie udało się odczytać tej oferty. Wklej jej treść.', 'blad'); }
}
$('ogl-plik').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; const nr = ++proba; zrodloOgl = null; stanOferty('Czytam ofertę…', 'szary praca');
  try { const d = await otworz(f); if (nr !== proba) return; $('ogloszenie').value = d.strony.flatMap(s => s.linie).map(l => l.words.map(w => w.text).join(' ')).join('\n'); $('tresc-ogl').open = false; analizuj(); }
  catch (x) { console.error(x); stanOferty(x instanceof Blad ? x.message : 'Nie udało się odczytać oferty. Wklej tekst.', 'blad'); }
});
function analizuj() {
  const tekst = $('ogloszenie').value.trim(); wym = wymagania(tekst); pokazWymagania();
  const jest = tekst.length > 20, p = jest ? podsumuj({ tekst, tytul: zrodloOgl?.tytul, ld: zrodloOgl?.ld }) : null, pola = p ? [['Stanowisko', p.stanowisko], ...p.pola].filter(([, v]) => v) : [];
  $('pod-pola').replaceChildren(...pola.flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })])); $('pod-pola').hidden = !pola.length;
  stanOferty(!jest ? '' : wym.length ? `Znalazłem wymagania: ${wym.filter(w => w.rodzaj !== 'pomin').length}.${kand.length ? '' : ' Teraz wrzuć CV.'}` : 'Nie widzę tu wymagań. Dodaj je ręcznie albo sprawdź, czy to jedna oferta.', jest && !wym.length ? 'blad' : 'szary');
  if (jest && !wym.length) $('wymagania-sekcja').open = true;
  odswiez(true);
}
const opis = w => { const r = rozloz(w.tekst); return r.chronione ? 'Pominięte: tego nie wolno brać pod uwagę w rekrutacji.' : r.miekkie ? 'Do oceny na rozmowie, nie wpływa na wynik.' : 'Szukam: ' + [...r.el.filter(e => e.typ !== 'slownik').map(e => e.nazwa), r.el.filter(e => e.typ === 'slownik').map(e => e.nazwa).join(r.albo ? ' lub ' : ', ')].filter(Boolean).join(', '); };
const wysokosci = () => $('wymagania').querySelectorAll('textarea').forEach(p => { p.style.height = 'auto'; p.style.height = p.scrollHeight + 3 + 'px'; });
$('wymagania-sekcja').addEventListener('toggle', wysokosci);
function pokazWymagania() {
  $('wymagania').replaceChildren(...wym.map(w => {
    const op = el('p', { className: 'szary', textContent: opis(w) }), pole = el('textarea', { value: w.tekst, rows: 1, 'aria-label': 'Treść wymagania' });
    pole.addEventListener('input', () => { w.tekst = pole.value; op.textContent = opis(w); wysokosci(); clearTimeout(zegar); zegar = setTimeout(odswiez, 500); });
    const wybor = el('select', { 'aria-label': 'Ważność' }, ...[['musi', 'Konieczne'], ['mile', 'Mile widziane'], ['pomin', 'Pomiń']].map(([v, t]) => el('option', { value: v, textContent: t, selected: v === w.rodzaj })));
    wybor.disabled = !!w.chronione; wybor.addEventListener('change', () => { w.rodzaj = wybor.value; odswiez(); });
    return el('li', {}, pole, wybor, op);
  }));
  $('wymagania-sekcja').hidden = $('ogloszenie').value.trim().length <= 20 && !wym.length; $('ile-wym').textContent = wym.length; wysokosci();
}
$('dodaj').addEventListener('click', () => { wym.push({ tekst: '', rodzaj: 'musi' }); pokazWymagania(); $('wymagania').lastElementChild.querySelector('textarea').focus(); });

// ---------- wczytanie CV ----------
let partia = 0, pokazowy = false;
const KROK = 1e5;                          // przesunięcie stron, żeby wiersze różnych stron się nie mieszały
function wczytajPliki(pliki) {
  if (!pliki.length) return; const s = sesja; $('scena').hidden = false; if (!czeka) { stanSceny('Otwieram CV…', true); requestAnimationFrame(() => doWidoku($('scena'))); }
  for (const f of pliki) { czeka++; partia++; kolejka = kolejka.then(() => s === sesja ? wczytaj(f, s) : null); }
}
async function wczytaj(plik, s) {
  const k = { nr: ++licznik, plik, nazwa: 'Kandydat ' + licznik };
  stanSceny('Czytam CV…', true);
  try {
    k.dok = await otworz(plik, c => pokazCzytanie(c));
    const linie = k.dok.strony.flatMap((s, nr) => s.linie.map(l => ({ nr, words: l.words.map(w => ({ ...w, y: w.y + nr * KROK })) })));
    const traf = znajdzDane(linie, { cv: true });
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
  kand.push(k); czeka--; $('klisza').parentElement.classList.remove('czyta');
  if (k.blad && !czeka && !kand.some(x => !x.blad)) $('scena').hidden = !k.dok;
  if (k.blad) stanSceny('Tego CV nie udało się ocenić.');
  // jedno CV: jego raport; kilka naraz: najlepszy kandydat; przykład: ktoś z brakami, żeby było co pokazać
  if (!czeka) { const wyn = wyniki(); if (wyn.length) otwarty = pokazowy ? (wyn[1] || wyn[0]).k : partia === 1 && !k.blad ? k : wyn[0].k; partia = 0; pokazowy = false; }
  if (!czeka) stanOferty(wym.length ? `Znalazłem wymagania: ${wym.filter(w => w.rodzaj !== 'pomin').length}.` : 'Wczytaj ofertę, żeby zobaczyć raport.', wym.length ? 'szary' : 'blad');
  odswiez(!czeka); if (!czeka && !k.blad && wym.length) doWidoku($('druk-cale'));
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
  if (czeka) return;                       // raport wychodzi dopiero, gdy wszystkie CV są gotowe
  const wyn = wyniki(), zle = kand.filter(k => k.blad), sa = wyn.length && wyn[0].wynik !== null;
  if (!wyn.some(r => r.k === otwarty)) otwarty = wyn[0]?.k || null;
  $('zle').hidden = !zle.length; $('zle').replaceChildren(...zle.map(k => el('li', {}, el('strong', { textContent: k.plik.name + ': ' }), k.blad)));
  $('kandydaci').hidden = !sa || wyn.length < 2; $('kandydaci').replaceChildren(...wyn.map(r => { const b = el('button', { type: 'button' }, nazwa(r.k), el('b', { textContent: r.wynik ?? '' })); b.setAttribute('aria-pressed', r.k === otwarty); b.addEventListener('click', () => { otwarty = r.k; odswiez(true); }); return b; }));
  $('druk-cale').hidden = !sa; if (!sa) { rysowanyDla = null; return; }
  pokazRaport(wyn.find(r => r.k === otwarty));
  if (druk) { const d = $('druk'); d.classList.remove('drukuj'); void d.offsetWidth; d.classList.add('drukuj'); }
  if (rysowanyDla !== otwarty) { rysowanyDla = otwarty; pokazStrony(); }
}
const punktyWym = o => [{ v: 100, podpis: 'Oferta' }, ...(o.skladowe.length > 1 && o.skladowe.length < 4 && !o.albo ? o.skladowe : [{ nazwa: 'W CV', v: o.v }]).map(x => ({ v: x.v * 100, podpis: x.nazwa, zly: x.v < 1 }))];
const rodzaj = o => o.w.rodzaj === 'musi' ? 'Konieczne' : 'Mile widziane';
const dowody = o => (o.dowody || []).map(d => el('p', { className: 'dowod' }, 'W CV: ', el('mark', { textContent: d.length > 150 ? d.slice(0, 147) + '…' : d })));
function pokazRaport(r) {
  const u = uzasadnij(r), box = $('tresc-raportu'), cs = getComputedStyle($('raport')), W = $('raport').clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), male = innerWidth >= 760 ? 320 : W;
  let zostalo = 100; const zjazd = [{ v: 100, podpis: 'Start' }, ...u.straty.map((x, i) => ({ v: zostalo -= x.pkt, podpis: u.straty.length > 8 ? '' : i === u.straty.length - 1 ? 'Wynik' : String(i + 1), zly: true }))];
  const kat = r.kategorie.filter(c => c.n);
  box.replaceChildren(
    el('header', {}, el('p', { className: 'szary', textContent: nazwa(r.k) }),
      el('div', { className: 'werdykt' }, el('h2', { className: 't-' + r.werdykt.typ, textContent: r.werdykt.tekst }), el('p', { className: 'wynik', 'aria-label': `${r.wynik} na 100` }, String(r.wynik), el('small', { textContent: ' / 100' }))),
      el('p', { className: 'wstep', textContent: u.wstep })),
    ...[u.straty.length ? el('section', {}, el('h2', { textContent: 'Skąd ten wynik' }), wykres(zjazd, { szer: W, wys: 130, jedn: '', opis: 'Punkty po każdym braku' }),
      el('ol', { className: 'rachunek' }, el('li', {}, el('span', { textContent: 'Start' }), el('span', { textContent: '100' })), ...u.straty.map((x, i) => el('li', {}, el('span', { textContent: `${i + 1}. ${x.nazwa}` }), el('b', { className: 't-nie', textContent: `−${x.pkt}` }))), el('li', {}, el('span', { textContent: 'Suma' }), el('span', { textContent: String(r.wynik) })))) : null,
    u.straty.length ? el('section', {}, el('h2', { className: 't-nie', textContent: `Tu się nie sprawdza (${u.straty.length})` }), el('ol', { className: 'poz' }, ...u.straty.map(({ o, pkt, dlaczego }, i) => el('li', {},
      el('div', { className: 'tyt' }, el('h3', { textContent: `${i + 1}. ${o.w.tekst}` }), el('b', { className: 't-nie', textContent: `−${pkt}` })), el('p', { className: 'dlaczego', textContent: dlaczego }), ...dowody(o), el('p', { className: 'szary', textContent: `${rodzaj(o)}. Zgodność: ${Math.round(o.v * 100)}%.` }), wykres(punktyWym(o), { szer: male, wys: 70, opis: o.w.tekst }))))) : null,
    u.plusy.length ? el('section', {}, el('h2', { className: 't-tak', textContent: `Tu się sprawdza (${u.plusy.length})` }), el('ul', { className: 'poz' }, ...u.plusy.map(o => el('li', {}, el('h3', { textContent: o.w.tekst }), ...dowody(o), el('p', { className: 'szary', textContent: [rodzaj(o), ...o.uwagi.map(t => t[0].toUpperCase() + t.slice(1))].join('. ') + '.' }), wykres(punktyWym(o), { szer: male, wys: 70, opis: o.w.tekst }))))) : null,
    kat.length > 1 ? el('section', {}, el('h2', { textContent: 'Wynik w kategoriach' }), wykres(kat.map(c => ({ v: c.wynik, podpis: c.nazwa.replace(' i narzędzia', ''), zly: c.wynik < 100 })), { szer: W, wys: 130, opis: 'Kategorie' })) : null,
    u.rozmowa.length ? el('section', {}, el('h2', { textContent: 'Tego z CV nie widać' }), el('p', { textContent: 'Oceń na rozmowie, nie wpływa na wynik:' }), el('ul', {}, ...u.rozmowa.map(t => el('li', { textContent: '• ' + t })))) : null].filter(Boolean));
}
let szerOkna = innerWidth, zegar2;
addEventListener('resize', () => { if (innerWidth === szerOkna) return; szerOkna = innerWidth; clearTimeout(zegar2); zegar2 = setTimeout(() => odswiez(), 200); });
$('kopiuj').addEventListener('click', async () => {
  const r = wyniki().find(r => r.k === otwarty), u = uzasadnij(r);
  const t = [`${r.k.nazwa}: ${r.werdykt.tekst}, ${r.wynik}/100`, u.wstep, u.straty.length ? '\nTu się nie sprawdza:\n' + u.straty.map((x, i) => `${i + 1}. ${x.o.w.tekst} (−${x.pkt})\n   ${x.dlaczego}`).join('\n') : '', u.plusy.length ? '\nTu się sprawdza:\n' + u.plusy.map(o => '- ' + o.w.tekst).join('\n') : '', '\nOcena powstała z samego tekstu CV.'].filter(Boolean).join('\n');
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
$('usun').addEventListener('click', () => { kand = kand.filter(k => k !== otwarty); otwarty = null; if (!kand.length) $('scena').hidden = true; odswiez(true); doWidoku(kand.length ? $('druk-cale') : document.body); });
$('pobierz').addEventListener('click', async () => {
  if (edycja()) $('edytuj').click();
  const k = otwarty, blob = await zapiszPdf([...$('strony').children]), plik = new File([blob], `kandydat-${k.nr}-zamazane.pdf`, { type: 'application/pdf' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [plik] })) try { await navigator.share({ files: [plik] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  const a = el('a', { href: URL.createObjectURL(blob), download: plik.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
});
function odNowa() { sesja++; proba++; czeka = partia = 0; kand = []; wym = []; otwarty = null; licznik = 0; zrodloOgl = null; $('ogloszenie').value = $('link').value = ''; $('scena').hidden = true; $('tresc-ogl').open = $('wymagania-sekcja').open = false; analizuj(); }
$('wyczysc').addEventListener('click', () => { odNowa(); scrollTo(0, 0); });
$('przyklad').addEventListener('click', async () => {
  odNowa(); const p = await import('./przyklad.js?v=8'); $('ogloszenie').value = p.OGLOSZENIE; analizuj(); pokazowy = true;
  wczytajPliki(p.CV.map((t, i) => new File([t], `przyklad-${i + 1}.txt`, { type: 'text/plain' })));
});
