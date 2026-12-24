import { otworz, zapiszPdf, Blad } from './czytaj.js?v=6';
import { wymagania, rozloz, przygotuj, ranking, podsumujKandydata } from './dopasuj.js?v=6';
import { pobierz, podsumuj, opisZeStruktury, adresZ, BladLinku } from './ogloszenie.js?v=6';
import { wykres } from './wykres.js?v=6';
import { znajdzDane } from '../zamazywarka/dane.js';
import { szukajTwarzy, zamaz, scal, przytnij } from '../zamazywarka/silnik.js';
const $ = id => document.getElementById(id);
const el = (tag, wl = {}, ...dz) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(wl)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...dz.filter(d => d != null)); return e; };
let wym = [], kand = [], licznik = 0, kolejka = Promise.resolve(), czeka = 0, otwarty = null;

// ---------- trzy kroki ----------
let krok = 1;
function idz(n) {
  krok = n; for (const i of [1, 2, 3]) { $('k' + i).hidden = i !== n; i === n ? $('z' + i).setAttribute('aria-current', 'step') : $('z' + i).removeAttribute('aria-current'); }
  scrollTo(0, 0); if (n === 3) pokazRanking();
}
for (const i of [1, 2, 3]) $('z' + i).addEventListener('click', () => idz(i));
$('dalej1').addEventListener('click', () => idz(2)); $('dalej2').addEventListener('click', () => idz(3));
const wysokosci = () => $('wymagania').querySelectorAll('textarea').forEach(p => { p.style.height = 'auto'; p.style.height = p.scrollHeight + 2 + 'px'; });
$('wymagania-sekcja').addEventListener('toggle', wysokosci);

// ---------- ogłoszenie ----------
let zegar;
let zrodloOgl = null, proba = 0;       // tytuł i dane strukturalne z linku; znikają, gdy ktoś wklei inną treść
$('ogloszenie').addEventListener('input', () => {
  const t = $('ogloszenie').value.trim();
  if (/^https?:\/\/\S+$/.test(t) && adresZ(t)) { $('ogloszenie').value = ''; $('link').value = t; $('tresc-ogl').open = false; return zLinku(); }
  if (!t) zrodloOgl = null; proba++; clearTimeout(zegar); zegar = setTimeout(analizuj, 500);
});
$('link-form').addEventListener('submit', e => { e.preventDefault(); zLinku(); });
async function zLinku() {
  const nr = ++proba, st = $('ogl-stan'), pisz = (t, k) => { st.textContent = t; st.className = k; }; $('link').blur();
  pisz('Czytam ogłoszenie, to może potrwać pół minuty…', 'cichy praca');
  try {
    const d = await pobierz($('link').value); if (nr !== proba) return pisz('', 'cichy');
    const opis = opisZeStruktury(d.ld); if (opis.length > 200 && !wymagania(d.tekst).length) d.tekst = opis;
    if (d.tekst.length < 150) throw new BladLinku('Pod tym linkiem nie ma treści ogłoszenia. Skopiuj ją i wklej niżej.');
    zrodloOgl = d; $('ogloszenie').value = d.tekst; $('tresc-ogl').open = false; analizuj();
    pisz(wym.length ? 'Ogłoszenie wczytane.' : 'Wczytałem stronę, ale nie widzę w niej wymagań. Sprawdź, czy to link do jednego ogłoszenia.', wym.length ? 'cichy' : 'blad');
  } catch (e) { if (nr !== proba) return; console.error(e); $('tresc-ogl').open = true; pisz(e instanceof BladLinku ? e.message : 'Nie udało się odczytać tego ogłoszenia. Wklej jego treść.', 'blad'); }
}
function pokazPodsumowanie() {
  const tekst = $('ogloszenie').value.trim(), box = $('podsumowanie'); if (tekst.length < 60) { box.hidden = true; return; }
  const p = podsumuj({ tekst, tytul: zrodloOgl?.tytul, ld: zrodloOgl?.ld }), lista = (t, l) => l.length ? el('div', {}, el('h3', { textContent: t }), el('ul', {}, ...l.map(x => el('li', { textContent: x })))) : null;
  const nazwy = r => [...new Set(wym.filter(w => w.rodzaj === r).flatMap(w => { const z = rozloz(w.tekst); return z.miekkie ? [] : z.el.map(e => e.typ !== 'slowa' ? e.nazwa : w.tekst.length < 45 ? w.tekst : ''); }))].filter(Boolean).slice(0, 10);
  $('pod-stan').textContent = p.stanowisko; $('pod-pola').replaceChildren(...[...p.pola, ['Konieczne', nazwy('musi').join(', ')], ['Mile widziane', nazwy('mile').join(', ')]].filter(([, v]) => v).flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));
  $('pod-listy').replaceChildren(...[lista('Zadania', p.zadania), lista('Co oferują', p.oferta)].filter(Boolean));
  box.hidden = !p.stanowisko && !$('pod-pola').children.length && !$('pod-listy').children.length;
}
function analizuj() { wym = wymagania($('ogloszenie').value); pokazWymagania(); pokazRanking(); pokazPodsumowanie(); }
const opis = w => { const r = rozloz(w.tekst); return r.chronione ? 'Pominięte: tego nie wolno brać pod uwagę w rekrutacji.' : r.miekkie ? 'Do oceny na rozmowie, nie wpływa na wynik.' : 'Szukam: ' + [...r.el.filter(e => e.typ !== 'slownik').map(e => e.nazwa), r.el.filter(e => e.typ === 'slownik').map(e => e.nazwa).join(r.albo ? ' lub ' : ', ')].filter(Boolean).join(', '); };
function pokazWymagania() {
  $('wymagania').replaceChildren(...wym.map(w => {
    const op = el('p', { className: 'cichy', textContent: opis(w) });
    const pole = el('textarea', { value: w.tekst, rows: 1, 'aria-label': 'Treść wymagania' }), wys = () => { pole.style.height = 'auto'; pole.style.height = pole.scrollHeight + 2 + 'px'; };
    pole.addEventListener('input', () => { w.tekst = pole.value; op.textContent = opis(w); wys(); clearTimeout(zegar); zegar = setTimeout(pokazRanking, 400); });
    const wybor = el('select', { 'aria-label': 'Ważność' }, ...[['musi', 'Konieczne'], ['mile', 'Mile widziane'], ['pomin', 'Pomiń']].map(([v, t]) => el('option', { value: v, textContent: t, selected: v === w.rodzaj })));
    wybor.disabled = !!w.chronione; wybor.addEventListener('change', () => { w.rodzaj = wybor.value; pokazRanking(); });
    requestAnimationFrame(wys);
    return el('li', {}, pole, wybor, op);
  }));
  const jest = $('ogloszenie').value.trim().length > 20;
  $('wymagania-brak').hidden = !(jest && !wym.length); $('wymagania-sekcja').hidden = $('dalej1').hidden = !jest && !wym.length; $('ile-wym').textContent = wym.length; if (jest && !wym.length) $('wymagania-sekcja').open = true; wysokosci();
}
$('dodaj').addEventListener('click', () => { wym.push({ tekst: '', rodzaj: 'musi' }); pokazWymagania(); $('wymagania').lastElementChild.querySelector('textarea').focus(); });
$('ogl-plik').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; proba++; zrodloOgl = null; $('ogl-stan').className = 'cichy'; $('ogl-stan').textContent = 'Czytam ogłoszenie…';
  try { const d = await otworz(f); $('ogloszenie').value = d.strony.flatMap(s => s.linie).map(l => l.words.map(w => w.text).join(' ')).join('\n'); $('ogl-stan').textContent = ''; $('tresc-ogl').open = false; analizuj(); }
  catch (x) { console.error(x); $('ogl-stan').textContent = x instanceof Blad ? x.message : 'Nie udało się odczytać ogłoszenia. Wklej tekst.'; }
});

// ---------- CV ----------
const KROK = 1e5;                          // przesunięcie stron, żeby wiersze różnych stron się nie mieszały
function wczytajPliki(pliki) { for (const f of pliki) { czeka++; kolejka = kolejka.then(() => wczytaj(f)); } stan(); }
async function wczytaj(plik) {
  const k = { nr: ++licznik, plik, nazwa: 'Kandydat ' + licznik };
  try {
    k.dok = await otworz(plik);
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
  } catch (e) { console.error(e); k.blad = e instanceof Blad ? e.message : 'Nie udało się odczytać tego pliku. Sprawdź to CV samodzielnie.'; }
  kand.push(k); czeka--; stan(); pokazRanking();
}
function stan() { $('cv-stan').textContent = czeka ? `Czytam CV, zostało: ${czeka}. Zdjęcia i skany trwają dłużej.` : kand.length ? `Wczytane CV: ${kand.length}` : ''; $('cv-stan').classList.toggle('praca', !!czeka); $('dalej2').hidden = !kand.length || !!czeka; $('ile-cv').textContent = kand.length ? `(${kand.length})` : ''; }
$('cv').addEventListener('change', e => { wczytajPliki([...e.target.files]); e.target.value = ''; });
$('zdjecie').addEventListener('change', e => { wczytajPliki([...e.target.files]); e.target.value = ''; });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) wczytajPliki([...e.dataTransfer.files]); });

// ---------- ranking ----------
const ETYK = { tak: ['✓', 'Jest'], czesc: ['~', 'Częściowo'], nie: ['✕', 'Nie znaleziono'], sprawdz: ['?', 'Sprawdź'], rozmowa: ['–', 'Na rozmowę'] };
function pokazRanking() {
  const wyn = ranking(wym, kand.filter(k => !k.blad)), zle = kand.filter(k => k.blad), maWym = wyn.some(r => r.wynik !== null);
  $('pusto').hidden = kand.length > 0; $('kopiuj').hidden = !maWym || !wyn.length;
  $('pusto').textContent = 'Tu pojawią się kandydaci. Dodaj najpierw ogłoszenie i CV.';
  if (krok !== 3) return;
  const szer = $('ranking').clientWidth - 34;
  const wiersz = r => {
    const p = r.wynik === null ? null : podsumujKandydata(r);
    const b = el('button', { className: 'kand', type: 'button' },
      el('span', { className: 'gora' }, el('strong', { textContent: r.k.jawny ? `${r.k.nazwa} (${r.k.plik.name})` : r.k.nazwa }), el('span', { className: 'proc', textContent: r.wynik === null ? '' : r.wynik + '%' })),
      p ? wykres(kategorie(r).map(pktKat), { szer, wys: 56, opis: r.k.nazwa }) : null,
      p ? el('span', { className: 'cichy', textContent: p.brak ? `Brakuje: ${p.brak}` : p.dopytaj ? `Dopytaj: ${p.dopytaj}` : 'Ma wszystko, czego szukasz' }) : el('span', { className: 'cichy', textContent: 'Brak wymagań do porównania' }));
    b.addEventListener('click', () => otworzKandydata(r.k)); return el('li', {}, b);
  };
  const g = t => wyn.filter(r => r.werdykt?.typ === t), grupy = !maWym ? [['Wczytane CV', wyn]] : [['Nadają się', g('tak')], ['Mogą się nadawać', g('czesc')], ['Raczej się nie nadają', g('nie')]];
  $('ranking').replaceChildren(...grupy.filter(g => g[1].length).flatMap(([t, l]) => [el('h3', { textContent: `${t} (${l.length})` }), el('ol', {}, ...l.map(wiersz))]),
    ...(zle.length ? [el('h3', { textContent: `Nieodczytane (${zle.length})` }), el('ul', {}, ...zle.map(k => el('li', { className: 'zly' }, el('strong', { textContent: k.plik.name }), el('span', { className: 'cichy', textContent: k.blad }))))] : []));
  if (otwarty) pokazOceny();
}
const kategorie = r => r.kategorie.filter(c => c.n), pktKat = c => ({ v: c.wynik / 100, podpis: c.nazwa.replace(' i narzędzia', '') });
let szerOkna = innerWidth, zegar2;
addEventListener('resize', () => { if (innerWidth === szerOkna) return; szerOkna = innerWidth; clearTimeout(zegar2); zegar2 = setTimeout(pokazRanking, 200); });
$('kopiuj').addEventListener('click', async () => {
  const t = ranking(wym, kand.filter(k => !k.blad)).map((r, i) => `${i + 1}. ${r.k.nazwa}: ${r.wynik}% (konieczne ${r.musiOk}/${r.musi})\n` + r.oceny.filter(o => ETYK[o.status]).map(o => `   ${ETYK[o.status][1]}: ${o.w.tekst}`).join('\n')).join('\n\n');
  try { await navigator.clipboard.writeText(t); $('kopiuj').textContent = 'Skopiowano'; } catch { $('kopiuj').textContent = 'Nie udało się skopiować'; }
  setTimeout(() => $('kopiuj').textContent = 'Kopiuj zestawienie', 2000);
});

// ---------- kandydat ----------
const okno = $('okno');
async function otworzKandydata(k) {
  otwarty = k; $('ok-nazwa').textContent = k.nazwa; $('edytuj').setAttribute('aria-pressed', false); $('oceny').replaceChildren(); okno.showModal(); pokazOceny(); okno.scrollTop = 0; await pokazStrony();
}
const stanTekst = o => [ETYK[o.status][1], o.brakuje?.length && o.status === 'czesc' ? 'nie znaleziono: ' + o.brakuje.join(', ') : '', ...(o.uwagi || [])].filter(Boolean).join(', ');
function pokazOceny() {
  const r = ranking(wym, [otwarty])[0], jest = r.wynik !== null; $('ocena').hidden = $('analiza').hidden = !jest;
  if (!jest) return;
  const p = podsumujKandydata(r);
  $('werdykt').replaceChildren(el('span', { className: 'w-' + r.werdykt.typ, textContent: ETYK[r.werdykt.typ][0], 'aria-hidden': 'true' }), el('span', { textContent: r.werdykt.tekst }), el('span', { className: 'proc', textContent: r.wynik + '%' }));
  $('zdanie').textContent = p.zdanie;
  $('skrot').replaceChildren(...[['Ma', p.ma], ['Brakuje', p.brak], ['Dopytaj', p.dopytaj]].filter(([, v]) => v).flatMap(([k, v]) => [el('dt', { textContent: k }), el('dd', { textContent: v })]));
  const kat = kategorie(r), szer = $('oceny').clientWidth, otwarte = new Set([...$('oceny').querySelectorAll('details[open]')].map(d => d.dataset.kat));
  const wiersz = (o, i) => el('li', { className: 's-' + o.status }, el('span', { className: 'nr', textContent: o.v === undefined ? '–' : i + 1 }),
    el('div', {}, el('strong', { textContent: o.w.tekst }), el('span', { className: 'stan' }, el('span', { className: 'znak', textContent: ETYK[o.status][0], 'aria-hidden': 'true' }), o.v === undefined ? 'Oceń na rozmowie' : `${Math.round(o.v * 100)}%. ${stanTekst(o)}${o.w.rodzaj === 'mile' ? ', mile widziane' : ''}`),
      ...(o.dowody || []).map(d => el('p', { className: 'dowod' }, el('mark', { textContent: d.length > 160 ? d.slice(0, 157) + '…' : d })))));
  const ile = n => `${n} ${n === 1 ? 'wymaganie' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'wymagania' : 'wymagań'}`;
  const blok = (nazwa, l, wynik) => { const d = el('details', { className: 'kat' }, el('summary', {}, el('span', { className: 'gora' }, el('strong', { textContent: nazwa }), wynik === null ? null : el('span', { className: 'proc', textContent: wynik + '%' })), wynik === null ? null : wykres(l.map((o, i) => ({ v: o.v, podpis: String(i + 1), pusty: o.w.rodzaj === 'mile' })), { szer, wys: 64, opis: nazwa }), el('span', { className: 'wiecej', textContent: ile(l.length) })), el('ul', {}, ...l.map(wiersz))); d.dataset.kat = nazwa; d.open = otwarte.has(nazwa); return d; };
  const rozm = r.oceny.filter(o => o.status === 'rozmowa');
  $('oceny').replaceChildren(...kat.map(c => blok(c.nazwa, c.oceny.filter(o => o.v !== undefined), c.wynik)), ...(rozm.length ? [blok('Oceń na rozmowie', rozm, null)] : []));
  $('legenda').hidden = !(r.linia.some(o => o.w.rodzaj === 'mile') && r.linia.some(o => o.w.rodzaj === 'musi'));
  $('wykres').replaceChildren(wykres(kat.map(pktKat), { szer: $('wykres').clientWidth, wys: 120, opis: 'Kategorie', klik: i => { const d = $('oceny').children[i]; d.open = true; d.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }));
}
async function pokazStrony() {
  const k = otwarty, box = $('strony'); box.replaceChildren(); $('jawne').textContent = k.jawny ? 'Ukryj dane' : 'Pokaż dane'; $('ok-plik').textContent = k.jawny ? k.plik.name : '';
  $('edytuj').disabled = !!k.jawny; $('pobierz').disabled = true; $('str-stan').className = 'praca'; $('str-stan').textContent = 'Zamazuję zdjęcie i dane…';
  let blad = false; k.zrodla = [];
  try {
    for (let nr = 0; nr < k.dok.strony.length; nr++) {
      const src = await k.dok.rysuj(nr); if (otwarty !== k) return;
      if (!k.twarze?.[nr]) { (k.twarze ??= [])[nr] = true; try { k.pola[nr].push(...await szukajTwarzy(src)); } catch (e) { console.error(e); blad = true; k.twarze[nr] = false; } }
      if (otwarty !== k) return;
      k.zrodla[nr] = src; const c = el('canvas', { width: src.width, height: src.height, 'aria-label': `Strona ${nr + 1}` }); box.append(c); rysuj(k, nr, c); dotyk(k, nr, c);
    }
    $('str-stan').className = blad ? 'blad' : ''; $('str-stan').textContent = blad ? 'Nie udało się sprawdzić zdjęć twarzy. Zamaż je ręcznie przyciskiem „Popraw zamazanie”.' : [k.dok.uwaga, k.jawny ? 'Dane są widoczne.' : 'Sprawdź, czy wszystko jest zamazane.'].filter(Boolean).join(' ');
    $('pobierz').disabled = !!k.jawny;
  } catch (e) { console.error(e); $('str-stan').className = 'blad'; $('str-stan').textContent = 'Nie udało się pokazać tego CV.'; }
}
const edycja = () => $('edytuj').getAttribute('aria-pressed') === 'true';
function rysuj(k, nr, c, nowe) {
  const g = c.getContext('2d'); g.drawImage(k.zrodla[nr], 0, 0); if (k.jawny) return;
  k.pola[nr].forEach(p => p.w > 0 && p.h > 0 && zamaz(g, k.zrodla[nr], p));
  if (edycja()) { const s = c.width / c.clientWidth; g.lineWidth = 2 * s; g.strokeStyle = '#c98a00'; [...k.pola[nr], ...(nowe ? [nowe] : [])].forEach(p => g.strokeRect(p.x, p.y, p.w, p.h)); }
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
  const on = !edycja(); $('edytuj').setAttribute('aria-pressed', on); $('strony').classList.toggle('edycja', on); $('str-stan').textContent = on ? 'Przeciągnij po CV, aby zamazać. Stuknij pole, aby je usunąć. Wyłącz, aby przewijać.' : 'Sprawdź, czy wszystko jest zamazane.'; przerysuj();
});
$('jawne').addEventListener('click', () => { otwarty.jawny = !otwarty.jawny; if (edycja()) $('edytuj').click(); pokazStrony(); pokazRanking(); });
$('usun').addEventListener('click', () => { kand = kand.filter(k => k !== otwarty); okno.close(); stan(); pokazRanking(); });
$('zamknij').addEventListener('click', () => okno.close());
okno.addEventListener('close', () => { if (otwarty) otwarty.zrodla = null; otwarty = null; $('strony').replaceChildren(); $('strony').classList.remove('edycja'); });
$('pobierz').addEventListener('click', async () => {
  if (edycja()) $('edytuj').click();
  const k = otwarty, blob = await zapiszPdf([...$('strony').children]), plik = new File([blob], `kandydat-${k.nr}-zamazane.pdf`, { type: 'application/pdf' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [plik] })) try { await navigator.share({ files: [plik] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  const a = el('a', { href: URL.createObjectURL(blob), download: plik.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
});
$('wyczysc').addEventListener('click', () => { if (czeka) return; kand = []; wym = []; licznik = 0; proba++; zrodloOgl = null; $('ogloszenie').value = $('link').value = ''; pokazPodsumowanie(); $('ogl-stan').textContent = ''; pokazWymagania(); pokazRanking(); stan(); });

// ---------- przykład ----------
$('przyklad').addEventListener('click', async () => {
  const p = await import('./przyklad.js?v=6'); proba++; zrodloOgl = null; $('ogl-stan').textContent = ''; $('ogloszenie').value = p.OGLOSZENIE; analizuj();
  wczytajPliki(p.CV.map((t, i) => new File([t], `przyklad-${i + 1}.txt`, { type: 'text/plain' }))); idz(3);
});
pokazRanking();
