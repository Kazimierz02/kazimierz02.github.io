// Raport końcowy jako PDF z prawdziwym tekstem i klikalnymi telefonami. Powstaje w przeglądarce, nic nie jest wysyłane.
import { SCENARIUSZ, NIE_PYTAJ } from './zestawienie.js?v=18';
const TU = new URL('./', import.meta.url).href, V = '?v=18';
const K = { tekst: '#15211e', szary: '#566762', linia: '#d3dcd8', krata: '#e4ece9', nieb: '#1c4fc4', czer: '#c22a17', ziel: '#0a7044', marker: '#ffe68a' };
let biblio;
const wczytaj = () => biblio ??= (async () => {
  if (!globalThis.jspdf) await new Promise((ok, zle) => { const s = document.createElement('script'); s.src = TU + 'vendor/jspdf/jspdf.umd.min.js' + V; s.onload = ok; s.onerror = () => zle(new Error('jspdf')); document.head.append(s); });
  const b64 = async n => { const r = await fetch(TU + 'fonty/' + n); if (!r.ok) throw new Error(n); const b = new Uint8Array(await r.arrayBuffer()); let t = ''; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t); };
  return { jsPDF: globalThis.jspdf.jsPDF, n: await b64('raport.ttf'), b: await b64('raport-b.ttf') };
})().catch(e => { biblio = null; throw e; });

export async function raportPdf(d) {
  const { jsPDF, n: fn, b: fb } = await wczytaj(), p = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  p.addFileToVFS('n.ttf', fn); p.addFont('n.ttf', 'T', 'normal'); p.addFileToVFS('b.ttf', fb); p.addFont('b.ttf', 'T', 'bold');
  p.setProperties({ title: `Raport z rekrutacji${d.stanowisko ? ': ' + d.stanowisko : ''}`, creator: 'Filtr CV' }); p.setLanguage?.('pl');
  const M = 46, W = 595.28 - 2 * M, DOL = 842 - 54; let y = M;
  const pismo = (r, gr, kol = K.tekst) => { p.setFont('T', gr ? 'bold' : 'normal'); p.setFontSize(r); p.setTextColor(kol); };
  // znaki spoza fontu (np. cyrylica, emoji) zamieniamy na „?”, żeby nie psuły pliku
  const cz = t => String(t).normalize('NFC').replace(/[\u00a0\u2009\u202f]/g, ' ').replace(/[^\n\u0020-\u017f\u0218-\u021b\u2010-\u2026\u20ac\u2212]/gu, '?');
  const lam = (t, w) => p.splitTextToSize(cz(t), w), miejsce = h => { if (y + h > DOL) { p.addPage(); y = M; return true; } };
  const tekst = (t, { r = 10.5, gr, kol, x = 0, w = W - x, odst = 5 } = {}) => { pismo(r, gr, kol); const il = r * 1.42; for (const l of lam(t, w)) { miejsce(il); pismo(r, gr, kol); p.text(l, M + x, y + r); y += il; } y += odst; };
  const kreska = (yy, kol = K.linia, gr = .7, x1 = M, x2 = M + W) => { p.setDrawColor(kol); p.setLineWidth(gr); p.line(x1, yy, x2, yy); };
  const h2 = (t, zapas = 90) => { if (y > M) y += 16; miejsce(30 + zapas); kreska(y, K.tekst, 1.8); y += 9; tekst(t, { r: 17, gr: 1, odst: 7 }); };
  const h3 = (t, zapas = 40) => { y += 4; miejsce(20 + zapas); tekst(t, { r: 12, gr: 1, odst: 3 }); };
  const pary = l => { for (const [k, v] of l) { const kw = 118; pismo(10, 0); const a = lam(k, kw - 10), b = lam(v, W - kw), h = Math.max(a.length, b.length) * 14 + 4; miejsce(Math.min(h, 200)); const y0 = y; pismo(10, 0, K.szary); a.forEach((t, i) => p.text(t, M, y0 + 10 + i * 14)); pismo(10, 0); b.forEach((t, i) => p.text(t, M + kw, y0 + 10 + i * 14)); y = y0 + h; } y += 4; };
  const punkty = l => { for (const t of l) { pismo(10.5, 0); const w = lam(t, W - 14); miejsce(w.length * 15); pismo(10.5, 0); p.text('•', M + 2, y + 10.5); w.forEach((s, i) => p.text(s, M + 14, y + 10.5 + i * 15)); y += w.length * 15 + 2; } y += 3; };
  const znak = (x, yy, v) => { if (v === .5) { p.setLineWidth(1.1); p.setDrawColor(K.nieb); p.setFillColor('#b9cdf5'); p.circle(x, yy, 3.6, 'FD'); return; } p.setLineWidth(1.1); p.setDrawColor(v ? K.nieb : '#a9b8b3'); p.setFillColor(K.nieb); p.circle(x, yy, v ? 4 : 3.4, v ? 'FD' : 'S'); };
  // tabela z powtarzanym nagłówkiem; kom: { t, gr, kol, tlo, znak }
  const tabela = (glowa, wiersze, sz, { srodek = true } = {}) => {
    const naglowek = () => { pismo(9.5, 1); let x = M; const l = glowa.map((t, i) => lam(t, sz[i] - 8)), h = Math.max(...l.map(a => a.length)) * 12.5 + 7; l.forEach((a, i) => { a.forEach((t, j) => p.text(t, srodek && i ? x + sz[i] / 2 : x + 2, y + 10 + j * 12.5, { align: srodek && i ? 'center' : 'left' })); x += sz[i]; }); y += h; kreska(y, K.tekst, 1.2); };
    miejsce(60); naglowek();
    for (const w of wiersze) {
      const kom = w.map(k => typeof k === 'object' ? k : { t: k }), l = kom.map((k, i) => { pismo(9.5, k.gr); return k.t == null ? [] : lam(k.t, (k.cala ? W : sz[i]) - 8); }), h = Math.max(1, ...l.map(a => a.length)) * 12.8 + 8;
      if (miejsce(h)) naglowek(); let x = M;
      kom.forEach((k, i) => {
        const cx = x + sz[i] / 2, sr = srodek && i;
        if (k.tlo) { pismo(9.5, k.gr); const tw = p.getTextWidth(cz(k.t)); p.setFillColor(k.tlo); p.rect(cx - tw / 2 - 3, y + 3, tw + 6, 13, 'F'); }
        if (k.znak !== undefined) znak(cx, y + 10, k.znak); pismo(9.5, k.gr, k.kol); l[i].forEach((t, j) => p.text(t, sr ? cx : x + 2, y + 13 + j * 12.8, { align: sr ? 'center' : 'left' })); x += sz[i];
      }); y += h; kreska(y);
    } y += 10;
  };
  const wykres = (pkt, { wys = 62, jedn = '%' } = {}) => {
    miejsce(wys + 40); const g = y + 16, X = i => pkt.length > 1 ? M + 14 + i * (W - 28) / (pkt.length - 1) : M + W / 2, Y = v => g + (1 - v / 100) * wys;
    p.setDrawColor(K.krata); p.setLineWidth(.4); for (let x = 0; x <= W; x += 10) p.line(M + x, g, M + x, g + wys); for (let q = 0; q <= wys; q += 10) p.line(M, g + q, M + W, g + q);
    kreska(g, '#9fb3ac', .7); kreska(g + wys, '#9fb3ac', .7); p.setDrawColor(K.nieb); p.setLineWidth(1.8); p.setLineJoin?.('round');
    for (let i = 1; i < pkt.length; i++) p.line(X(i - 1), Y(pkt[i - 1].v), X(i), Y(pkt[i].v));
    pkt.forEach((q, i) => { p.setFillColor(q.zly ? K.czer : K.nieb); p.setDrawColor('#ffffff'); p.setLineWidth(1.2); p.circle(X(i), Y(q.v), 4, 'FD'); pismo(9, 1); const t = Math.round(q.v) + jedn, a = { align: 'center' }; p.text(t, X(i), Y(q.v) - 7, a); pismo(9, 0, K.szary); p.text(cz(q.podpis), X(i), g + wys + 13, a); }); y = g + wys + 24;
  };
  const wiele = d.n > 1, proc = v => Math.round(v * 100) + '%', kolN = d.n > 7 ? 34 : d.n > 5 ? 42 : 50, sz = [W - kolN * d.n, ...d.osoby.map(() => kolN)], nr = d.osoby.map(o => 'Nr ' + o.nr), kolW = o => o.werdykt.typ === 'tak' ? K.ziel : o.werdykt.typ === 'nie' ? K.czer : K.tekst;

  // ---------- strona tytułowa z listą telefonów ----------
  tekst('Raport z rekrutacji', { r: 11, kol: K.szary, odst: 0 }); tekst(d.stanowisko || 'Porównanie kandydatów', { r: 25, gr: 1, odst: 2 });
  tekst([...d.pola.filter(([k]) => ['Firma', 'Miejsce', 'Tryb', 'Umowa'].includes(k)).map(([, v]) => v), d.data].join(', '), { kol: K.szary, odst: 2 });
  tekst(`Kandydaci: ${d.n}. Średni score: ${d.srednia}. Mocny fit: ${d.ile.tak}, do domknięcia na callu: ${d.ile.czesc}, słaby fit: ${d.ile.nie}.`, { kol: K.szary });
  h2('Rekomendacja'); d.wnioski.forEach(t => tekst(t, { r: 11 }));
  h2(d.kontakty ? 'Lista telefonów' : 'Kolejność rozmów');
  for (const o of d.osoby) {
    miejsce(66); const y0 = y; pismo(24, 1, kolW(o)); p.text(String(o.wynik), M + 40, y0 + 25, { align: 'right' }); pismo(8.5, 0, K.szary); p.text('na 100', M + 40, y0 + 37, { align: 'right' });
    pismo(12.5, 1); p.text(lam(`${o.m}. ${o.nazwa}`, 250)[0], M + 56, y0 + 13); pismo(10, 0, kolW(o)); p.text(cz(`${o.plan}. ${o.werdykt.tekst}.`), M + 56, y0 + 28); pismo(9.5, 0, K.szary); p.text(cz(`${o.imie ? `Nr ${o.nr}. ` : ''}Must have: ${o.musi}. Staż: ${o.fakty.staz}.`), M + 56, y0 + 42);
    if (d.kontakty) {
      const px = M + W; pismo(14, 1, o.tel ? K.nieb : K.szary); const t = o.tel || 'brak telefonu w CV'; if (!o.tel) pismo(10, 0, K.szary); p.text(t, px, y0 + 14, { align: 'right' }); if (o.telLink) { const w = p.getTextWidth(t); p.link(px - w - 4, y0, w + 8, 20, { url: 'tel:' + o.telLink }); }
      if (o.mail) { pismo(9.5, 0, K.szary); const m = lam(o.mail, 210)[0], w = p.getTextWidth(m); p.text(m, px, y0 + 28, { align: 'right' }); p.link(px - w, y0 + 18, w, 14, { url: 'mailto:' + o.mail }); }
    }
    y = y0 + 52; kreska(y); y += 8;
  }

  const rozm = d.osoby.filter(o => o.rozmowa);
  if (rozm.length) { h2('Rozmowy', 60); for (const o of rozm) { const r = o.rozmowa; miejsce(40); tekst(`${o.nazwa}: ${[r.status, r.ocena && `ocena ${r.ocena} na 5`].filter(Boolean).join(', ') || 'notatka'}`, { r: 11, gr: 1, odst: 1 }); if (r.termin) tekst(`Termin: ${r.termin}.`, { r: 9.5, kol: K.szary, odst: 1 }); if (r.notatka) tekst(r.notatka, { r: 10.5, odst: 1 }); y += 3; kreska(y); y += 7; } }

  // ---------- porównanie ----------
  if (wiele) {
  if (d.liczby.length) {
      h2('Pula w liczbach', 80); const kw = W / 4; miejsce(84); d.liczby.forEach(([k, v], i) => { const x = M + (i % 4) * kw, yy = y + Math.floor(i / 4) * 46; pismo(15, 1); p.text(cz(v), x, yy + 14); pismo(8.5, 0, K.szary); lam(k, kw - 10).forEach((t, j) => p.text(t, x, yy + 26 + j * 10)); }); y += 46 * Math.ceil(d.liczby.length / 4);
    }
    h2('Wymagania z oferty', 150); tekst(`Kolumny są ułożone od najwyższego score: ${d.osoby.map(o => `nr ${o.nr}${o.imie ? ' ' + o.imie : ''}`).join(', ')}.`, { r: 9.5, kol: K.szary });
    tabela(['Wymaganie', ...nr], [...d.wymagania.map((w, i) => [`${i + 1}. ${w.tekst} (${w.rodzaj === 'musi' ? 'must have' : 'nice to have'}${d.wlasneWagi ? ', ważność ' + w.waga : ''})`, ...w.v.map(v => v >= 1 ? { t: proc(v), gr: 1, tlo: K.marker } : { t: proc(v), kol: v ? K.tekst : K.czer })]), [{ t: 'Score', gr: 1 }, ...d.osoby.map(o => ({ t: o.wynik, gr: 1 }))]], sz);
    h2('Najtrudniejsze wymagania w tej puli', 150); tekst('Odsetek osób, które spełniają wymaganie w całości. Numery jak w tabeli wyżej.', { r: 9.5, kol: K.szary }); if (d.wymagania.length > 1) wykres(d.wymagania.map((w, i) => ({ v: 100 * w.pelne / d.n, podpis: `${i + 1}`, zly: w.pelne < d.n / 2 })), { wys: 60 });
    if (d.zadania.length) { h2('Obowiązki z oferty', 120); tekst('Kto ma w CV ślad podobnych zadań. Pełne kółko: wyraźny, jasne: częściowy, puste: brak. To wskazówka, nie wpływa na score.', { r: 9.5, kol: K.szary }); tabela(['Obowiązek', ...nr], d.zadania.map(z => [z.tekst.length > 150 ? z.tekst.slice(0, 148) + '…' : z.tekst, ...z.v.map(v => ({ znak: v }))]), sz); }
    const wier = l => l.map(s => [s.nazwa, ...s.ma.map(m => ({ znak: m }))]), zO = d.umiej.filter(s => s.zOferty), wsp = d.umiej.filter(s => !s.zOferty && s.ile > 1);
    if (zO.length || wsp.length) { h2('Konkretne umiejętności'); y += 1; znak(M + 5, y + 7, true); pismo(9.5, 0, K.szary); p.text('jest w CV', M + 14, y + 10.5); znak(M + 75, y + 7, false); p.text('nie ma w CV', M + 84, y + 10.5); y += 20; }
    if (zO.length) tabela(['Z oferty', ...nr], wier(zO), sz); if (wsp.length) tabela(['Dodatkowe, u co najmniej dwóch osób', ...nr], wier(wsp), sz);
    if (d.wyjatkowe.length) { h3('Ma to tylko jedna osoba'); pary(d.wyjatkowe.map(x => [x.o.nazwa, x.l.join(', ')])); }
    h2('Staż, wykształcenie, języki', 120); tabela(['Kandydat', 'Staż', 'Studia', 'Języki', 'Prawo jazdy'], d.osoby.map(o => [{ t: o.nazwa, gr: 1 }, o.fakty.staz, o.fakty.edukacja, o.fakty.jezyki.join(', ') || 'brak w CV', o.fakty.prawko ? (o.fakty.prawko === 'tak' ? 'tak' : 'kat. ' + o.fakty.prawko) : 'brak w CV']), [138, 84, 84, W - 382, 76], { srodek: false });
    h2('Score na wykresach', 170); h3('Cała oferta', 135); wykres(d.osoby.map(o => ({ v: o.wynik, podpis: 'Nr ' + o.nr, zly: o.werdykt.typ === 'nie' })), { wys: 80, jedn: '' });
    for (const c of d.kategorie) { h3(c.nazwa, 100); wykres(c.v.map((v, i) => ({ v, podpis: nr[i], zly: v < 50 })), { wys: 50 }); }
    const zz = d.osoby.filter(o => o.zysk.length); if (zz.length) { h2('Co może zmienić jeden telefon', 70); tekst('Score, jeśli kandydat potwierdzi w rozmowie to, czego nie ma w CV.', { r: 9.5, kol: K.szary }); pary(zz.map(o => [`${o.nazwa}, dziś ${o.wynik}`, o.zysk.map(z => `${z.nazwa.length > 70 ? z.nazwa.slice(0, 68) + '…' : z.nazwa}: ${z.po} (+${z.pkt})`).join('; ')])); }
    h2('Co dzieli kolejne miejsca'); for (const r of d.roznice) { h3(r.pkt ? `${r.a.nazwa} i ${r.b.nazwa}: różnica ${r.pkt} pkt` : `${r.a.nazwa} i ${r.b.nazwa}: remis`, 60); pary([[r.a.nazwa, r.atutyA.join('; ') || 'brak przewagi'], [r.b.nazwa, r.atutyB.join('; ') || 'brak przewagi'], ...(r.obaBrak.length ? [['Wspólny gap', r.obaBrak.join('; ')]] : [])]); }
  }

  const opis = () => {
  h2('Scenariusz calla na 20 minut', 120); pary(SCENARIUSZ); tekst(NIE_PYTAJ, { r: 9.5, kol: K.szary });
    h2('Jak czytać ten raport'); tekst(`Score powstał z samego tekstu CV: ${d.opisWag}. ` + 'Umiejętność, której ktoś nie wpisał, wygląda tu jak brak, dlatego przy każdej osobie są pytania na call. Decyzję podejmuje człowiek.');
    if (d.kontakty) tekst('Raport zawiera imiona i telefony. Udostępniaj go tylko osobom z tej rekrutacji i usuń po jej zakończeniu.');
  };
  if (wiele) opis();

  // ---------- karty kandydatów ----------
  for (const o of d.osoby) {
    p.addPage(); y = M; pismo(38, 1, kolW(o)); p.text(String(o.wynik), M + W, y + 30, { align: 'right' }); const y0 = y;
    tekst(o.imie ? `Karta kandydata nr ${o.nr}` : 'Karta kandydata', { kol: K.szary, odst: 0 }); tekst(o.nazwa, { r: 21, gr: 1, w: W - 90, odst: 1 }); tekst(`${o.werdykt.tekst}. ${o.plan}.`, { gr: 1, kol: kolW(o), odst: 2 });
    if (o.tel || o.mail) { const yy = y; tekst([o.tel && 'tel. ' + o.tel, o.mail].filter(Boolean).join(', '), { r: 11.5, gr: 1 }); if (o.telLink) p.link(M, yy, p.getTextWidth('tel. ' + o.tel), 17, { url: 'tel:' + o.telLink }); }
    y = Math.max(y, y0 + 44) + 4; tekst(o.u.wstep, { r: 11 });
    pary([['Staż', o.fakty.staz], ['Wykształcenie', o.fakty.edukacjaZ || o.fakty.edukacja], ['Języki', o.fakty.jezyki.join(', ') || 'brak w CV'], ['Umiejętności', o.skille.map(s => s.nazwa).join(', ') || 'brak w CV'], ...(o.kursy.length ? [['Kursy i certyfikaty', o.kursy.join('; ')]] : [])]);
    if (o.prace.length) { h3('Przebieg kariery', 30); pary(o.prace.map(q => [q.okres, `${q.opis}, ${q.ile}`])); }
    h2('Wymaganie po wymaganiu', 110); if (o.linia.length > 1) wykres(o.linia.map((x, i) => ({ v: x.v * 100, podpis: String(i + 1), zly: x.v < 1 })), { wys: 56 });
    o.linia.forEach((x, i) => {
      const s = o.u.straty.find(q => q.o === x); pismo(10.5, 1); const l = lam(`${i + 1}. ${x.w.tekst}`, W - 60); miejsce(l.length * 14.5 + 30); pismo(10.5, 1, s ? K.czer : K.ziel); p.text(s ? '−' + s.pkt : 'OK', M + W, y + 11, { align: 'right' }); pismo(10.5, 1); l.forEach((q, j) => p.text(q, M, y + 11 + j * 14.5)); y += l.length * 14.5 + 2;
      if (s) tekst(s.dlaczego, { r: 10, odst: 1 }); const c = x.dowody?.[0]; if (c) tekst(`W CV: „${c.length > 180 ? c.slice(0, 178) + '…' : c.replace(/^•\s*/, '')}”`, { r: 9.5, kol: K.szary, odst: 1 }); y += 3; kreska(y); y += 6;
    });
    h2('Pytania na call'); punkty(o.pytania); if (o.zysk.length) tekst(`Najwięcej zmieni: ${o.zysk[0].nazwa}. Po potwierdzeniu score rośnie z ${o.wynik} do ${o.zysk[0].po}.`, { gr: 1, r: 10 });
    // arkusz do wypełnienia w trakcie rozmowy
    const kry = [...o.linia.filter(x => x.w.rodzaj === 'musi').map(x => x.w.tekst), ...o.u.rozmowa, 'Motywacja do tej roli', 'Sposób komunikacji'].slice(0, 9);
    h2('Arkusz oceny rozmowy', 100); tekst('Zakreśl ocenę od 1 (słabo) do 5 (bardzo dobrze).', { r: 9.5, kol: K.szary }); tabela(['Kryterium', '1', '2', '3', '4', '5'], kry.map(t => [t.length > 110 ? t.slice(0, 108) + '…' : t, ...[1, 2, 3, 4, 5].map(() => ({ znak: 0 }))]), [W - 150, 30, 30, 30, 30, 30]);
    if (DOL - y > 66) { y += 4; tekst('Notatki z rozmowy', { gr: 1, odst: 0 }); while (y + 22 < DOL + 6) { y += 22; kreska(y); } }  // tyle linii, ile zostało miejsca
  }
  if (!wiele) opis();
  const N = p.getNumberOfPages(); for (let i = 1; i <= N; i++) { p.setPage(i); pismo(8.5, 0, K.szary); p.text(cz(`${d.stanowisko ? d.stanowisko.slice(0, 60) + ', ' : ''}${d.data}${d.kontakty ? '. Zawiera dane osobowe' : ''}`), M, 842 - 26); p.text(`${i} z ${N}`, M + W, 842 - 26, { align: 'right' }); }
  return new File([p.output('blob')], d.plik, { type: 'application/pdf' });
}
