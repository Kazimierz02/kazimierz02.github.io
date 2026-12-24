// Otwiera CV (PDF, DOCX, TXT, zdjęcie) w przeglądarce i zwraca tekst ze współrzędnymi oraz obraz stron.
import { czytajTekst } from '../zamazywarka/silnik.js';
const V = new URL('./vendor/', import.meta.url).href, SZER = 1240, MAX_MB = 25, MAX_STRON = 12;
const plotno = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };
export class Blad extends Error {}

/** -> { strony: [{ linie, w, h }], rysuj(nr) -> canvas, uwaga } */
export async function otworz(plik, naObraz) {
  if (plik.size > MAX_MB * 1048576) throw new Blad(`Plik jest większy niż ${MAX_MB} MB.`);
  const bajty = new Uint8Array(await plik.slice(0, 8).arrayBuffer()), nazwa = plik.name.toLowerCase();
  if (bajty[0] === 0x25 && bajty[1] === 0x50) return pdf(plik, naObraz);
  if (bajty[0] === 0x50 && bajty[1] === 0x4b) return docx(plik);
  if (/\.(?:txt|md)$/.test(nazwa) || plik.type === 'text/plain') return zTekstu((await plik.text()).split(/\r?\n/));
  if (/\.(?:doc|rtf|odt|pages)$/.test(nazwa)) throw new Blad('Ten format nie jest obsługiwany. Zapisz CV jako PDF.');
  return obraz(plik, naObraz);
}

// ---------- PDF ----------
let pdfjs;
async function otworzPdf(plik) {
  if (!pdfjs) { pdfjs = await import('./vendor/pdf/pdf.min.js'); pdfjs.GlobalWorkerOptions.workerSrc = V + 'pdf/pdf.worker.min.js'; }
  try { return await pdfjs.getDocument({ data: await plik.arrayBuffer(), standardFontDataUrl: V + 'pdf/fonty/', wasmUrl: V + 'pdf/wasm/', isEvalSupported: false, enableXfa: false }).promise; }
  catch (e) { throw new Blad(e.name === 'PasswordException' ? 'PDF jest zabezpieczony hasłem.' : 'Nie udało się otworzyć tego PDF.'); }
}
async function stronaPdf(dok, nr) {
  const s = await dok.getPage(nr + 1), v0 = s.getViewport({ scale: 1 }), v = s.getViewport({ scale: SZER / v0.width }), c = plotno(v.width, v.height);
  await s.render({ canvas: c, viewport: v }).promise; s.cleanup(); return c;
}
const RYSUJ = {
  pdf: plik => async nr => { const d = await otworzPdf(plik); try { return await stronaPdf(d, nr); } finally { await d.loadingTask.destroy(); } },
  tekst: (_, strony) => async nr => {
    const s = strony[nr], c = plotno(s.w, s.h), k = c.getContext('2d'); k.fillStyle = '#fff'; k.fillRect(0, 0, s.w, s.h); k.fillStyle = '#1b1f1d'; k.font = PISMO; k.textBaseline = 'top';
    for (const l of s.linie) for (const w of l.words) k.fillText(w.text, w.x, w.y + 2); return c;
  },
  obraz: plik => async () => {
    const url = URL.createObjectURL(plik), img = new Image(); img.src = url;
    try { await img.decode(); } catch { throw new Blad('Nie udało się otworzyć pliku. Użyj PDF, DOCX, JPG lub PNG.'); } finally { URL.revokeObjectURL(url); }
    const s = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight)), c = plotno(img.naturalWidth * s, img.naturalHeight * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c;
  }
};
/** Dokument z odczytanymi wcześniej stronami, np. z zapisanej rekrutacji: bez ponownego czytania tekstu. */
export const odtworz = (plik, { typ, strony, uwaga = '' }) => { if (!RYSUJ[typ]) throw new Blad('Nieznany rodzaj dokumentu w zapisie.'); return { typ, strony, uwaga, rysuj: RYSUJ[typ](plik, strony) }; };
async function pdf(plik, naObraz) {
  const dok = await otworzPdf(plik), strony = [], n = Math.min(dok.numPages, MAX_STRON);
  try {
    for (let i = 0; i < n; i++) {
      const s = await dok.getPage(i + 1), v0 = s.getViewport({ scale: 1 }), v = s.getViewport({ scale: SZER / v0.width });
      let linie = zPdf((await s.getTextContent()).items, v);
      if (linie.reduce((a, l) => a + l.words.length, 0) < 15) {          // skan bez warstwy tekstowej
        const c = await stronaPdf(dok, i); if (!i) naObraz?.(c); const o = await czytajTekst(c); if (o.length > linie.length) linie = o; c.width = 0;
      }
      // twarzy szukamy tylko na stronach, na których jest jakieś zdjęcie
      const O = pdfjs.OPS, obr = new Set([O.paintImageXObject, O.paintInlineImageXObject, O.paintImageXObjectRepeat, O.paintImageMaskXObject].filter(x => x !== undefined));
      const zdjecia = await s.getOperatorList().then(l => l.fnArray.some(f => obr.has(f))).catch(() => true);
      strony.push({ linie, zdjecia, w: Math.round(v.width), h: Math.round(v.height) });
    }
  } finally { await dok.loadingTask.destroy(); }
  return odtworz(plik, { typ: 'pdf', strony, uwaga: dok.numPages > n ? `Sprawdzono pierwsze ${n} stron.` : '' });
}
const miara = plotno(1, 1).getContext('2d'); miara.font = '20px Arial, sans-serif';
function zPdf(items, v) {
  const linie = []; let l = null, kon = 0, baza = 0, wys = 0;
  for (const it of items) {
    if (!it.str?.trim()) { if (it.str && l) l.spacja = true; continue; }
    const t = pdfjs.Util.transform(v.transform, it.transform), h = Math.hypot(t[2], t[3]) || 12, x = t[4], y = t[5], w = it.width * v.scale;
    const ta = l && Math.abs(y - baza) < Math.min(h, wys) * .45 && x > kon - h && x - kon < h * 2.2;
    if (!ta) { l = { words: [] }; linie.push(l); }
    const calosc = miara.measureText(it.str).width || 1; let poz = 0;
    it.str.split(/(\s+)/).forEach((cz, i) => {
      if (!cz) return; const cw = miara.measureText(cz).width / calosc * w;
      if (cz.trim()) {
        const ost = l.words.at(-1), wx = x + poz;
        if (i === 0 && ta && ost && !l.spacja && wx - (ost.x + ost.w) < h * .12) { ost.text += cz; ost.w = wx + cw - ost.x; }
        else l.words.push({ text: cz, x: wx, y: y - h * .85, w: cw, h: h * 1.1 });
      }
      poz += cw;
    });
    l.spacja = /\s$/.test(it.str); kon = x + w; baza = y; wys = h;
  }
  return linie;
}

// ---------- DOCX ----------
async function docx(plik) {
  const { unzipSync, strFromU8 } = await import('./vendor/fflate.js'); let zip;
  try { zip = unzipSync(new Uint8Array(await plik.arrayBuffer()), { filter: f => /^word\/(?:document|header\d*|footer\d*)\.xml$/.test(f.name) && f.originalSize < 2e7 }); } catch { throw new Blad('Nie udało się otworzyć tego pliku Word.'); }
  if (!zip['word/document.xml']) throw new Blad('To nie jest dokument Word (.docx).');
  const wiersze = [], pliki = Object.keys(zip).sort((a, b) => (/header/.test(b) - /header/.test(a)) || (/document/.test(b) - /document/.test(a)));
  for (const n of pliki) {
    const x = new DOMParser().parseFromString(strFromU8(zip[n]), 'application/xml');
    [...x.getElementsByTagName('mc:Fallback')].forEach(e => e.remove());
    for (const p of x.getElementsByTagName('w:p')) {
      let t = '';
      const idz = e => { for (const c of e.childNodes) { if (c.nodeName === 'w:p') continue; if (c.nodeName === 'w:t') t += c.textContent; else if (c.nodeName === 'w:tab') t += '   '; else if (c.nodeName === 'w:br' || c.nodeName === 'w:cr') t += '\n'; else if (c.nodeName !== 'w:pPr' && c.nodeName !== 'w:rPr') idz(c); } };
      idz(p); wiersze.push(...t.split('\n'));
    }
  }
  return { ...zTekstu(wiersze), uwaga: 'Podgląd pokazuje sam tekst, bez układu i zdjęć z pliku Word.' };
}

// ---------- sam tekst: układamy go na stronach, żeby dało się go zamazać tak samo jak obraz ----------
const F = 25, PISMO = `${F}px Arial, sans-serif`;
function zTekstu(wiersze) {
  const M = 90, LH = 38, W = SZER, H = 1754, strony = [{ linie: [], w: W, h: H }]; let y = M;
  const g = plotno(1, 1).getContext('2d'); g.font = PISMO; const sp = g.measureText(' ').width;
  for (const t of wiersze) {
    const sl = t.trim().split(/\s+/).filter(Boolean); if (!sl.length) { y += LH * .5; continue; }
    let x = M; const words = []; if (y > H - M - LH) { strony.push({ linie: [], w: W, h: H }); y = M; }
    for (const text of sl) {
      const w = g.measureText(text).width; if (x > M && x + w > W - M) { x = M; y += LH; }
      if (y > H - M) { strony.at(-1).linie.push({ words: words.splice(0) }); strony.push({ linie: [], w: W, h: H }); y = M; x = M; }
      words.push({ text, x, y, w, h: F * 1.15 }); x += w + sp;
    }
    if (words.length) strony.at(-1).linie.push({ words }); y += LH;
  }
  return odtworz(null, { typ: 'tekst', strony });
}

// ---------- zdjęcie ----------
async function obraz(plik, naObraz) {
  const c = await RYSUJ.obraz(plik)(); naObraz?.(c); const linie = await czytajTekst(c), s = { linie, zdjecia: true, w: c.width, h: c.height }; c.width = 0;
  return odtworz(plik, { typ: 'obraz', strony: [s] });
}

// ---------- zapis zamazanych stron jako PDF z samych obrazów (pod zamazaniem nie ma tekstu) ----------
export async function zapiszPdf(plotna) {
  const enc = new TextEncoder(), cz = [], poz = []; let dl = 0;
  const pisz = d => { const b = typeof d === 'string' ? enc.encode(d) : d; cz.push(b); dl += b.length; }, ob = (n, ...d) => { poz[n] = dl; pisz(`${n} 0 obj\n`); d.forEach(pisz); pisz('\nendobj\n'); };
  pisz('%PDF-1.4\n'); ob(1, '<</Type/Catalog/Pages 2 0 R>>');
  ob(2, `<</Type/Pages/Count ${plotna.length}/Kids[${plotna.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  for (const [i, c] of plotna.entries()) {
    const n = 3 + i * 3, W = 595, H = Math.round(595 * c.height / c.width), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .88)), jpg = new Uint8Array(await blob.arrayBuffer()), op = `q ${W} 0 0 ${H} 0 0 cm /I Do Q`;
    ob(n, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`);
    ob(n + 1, `<</Length ${op.length}>>stream\n${op}\nendstream`);
    ob(n + 2, `<</Type/XObject/Subtype/Image/Width ${c.width}/Height ${c.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${jpg.length}>>stream\n`, jpg, '\nendstream');
  }
  const x = dl; pisz(`xref\n0 ${poz.length}\n0000000000 65535 f \n${poz.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size ${poz.length}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
  return new Blob(cz, { type: 'application/pdf' });
}
