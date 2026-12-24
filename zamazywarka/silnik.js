// Wspólny silnik Zamazywarki i Filtra CV: wykrywanie twarzy, odczyt tekstu, zamazywanie.
// Wszystko działa w przeglądarce, żaden obraz nie jest wysyłany.
import { znajdzDane } from './dane.js';
const VENDOR = new URL('./vendor/', import.meta.url).href;
let faceapi, ocr;

export async function szukajTwarzy(zrodlo) {
  if (!faceapi) {
    const f = await import('./vendor/face/face-api.esm.js');
    await f.tf.ready();
    await f.nets.ssdMobilenetv1.loadFromUri(VENDOR + 'face');
    faceapi = f;
  }
  const W = zrodlo.width, H = zrodlo.height, opcje = new faceapi.SsdMobilenetv1Options({ minConfidence: .3, maxResults: 100 });
  // całe zdjęcie + cztery zachodzące na siebie części, żeby złapać małe twarze w tle
  const kawalki = [[0, 0, W, H]];
  if (Math.max(W, H) > 900) for (const x of [0, .4]) for (const y of [0, .4]) kawalki.push([x * W, y * H, .6 * W, .6 * H]);
  const c = document.createElement('canvas'), znalezione = [];
  for (const [x, y, w, h] of kawalki) {
    const s = Math.min(1, 1024 / Math.max(w, h));
    c.width = w * s; c.height = h * s;
    c.getContext('2d').drawImage(zrodlo, x, y, w, h, 0, 0, c.width, c.height);
    for (const d of await faceapi.detectAllFaces(c, opcje)) {
      const b = d.box, px = b.width * .32, pg = b.height * .3, pd = b.height * .12;  // zapas na włosy i uszy
      znalezione.push(przytnij({ x: x + (b.x - px) / s, y: y + (b.y - pg) / s, w: (b.width + 2 * px) / s, h: (b.height + pg + pd) / s, typ: 'twarz' }, zrodlo));
    }
  }
  return scal(znalezione);
}

/** Odczyt tekstu z obrazu -> linie [{words:[{text,x,y,w,h}]}]. psm: '3' układ strony, '11' tekst rozproszony. */
export async function czytajTekst(zrodlo, psm = '3') {
  if (!ocr) {
    const T = (await import('./vendor/ocr/tesseract.esm.min.js')).default, baza = VENDOR + 'ocr';
    ocr = await T.createWorker('pol', 1, { workerPath: baza + '/worker.min.js', corePath: baza, langPath: baza, workerBlobURL: false });
  }
  await ocr.setParameters({ tessedit_pageseg_mode: psm });
  const { data } = await ocr.recognize(zrodlo, {}, { blocks: true, text: false });
  return (data.blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines).map(l => ({
    words: l.words.filter(w => w.confidence > 15 && /[\p{L}\d]/u.test(w.text)).map(w => ({ text: w.text, x: w.bbox.x0, y: w.bbox.y0, w: w.bbox.x1 - w.bbox.x0, h: w.bbox.y1 - w.bbox.y0 }))
  })).filter(l => l.words.length);
}

export const poleSlowa = (w, typ, zrodlo) => { const m = Math.max(3, w.h * .18); return przytnij({ x: w.x - m, y: w.y - m, w: w.w + 2 * m, h: w.h + 2 * m, typ }, zrodlo); };

export async function szukajTekstu(zrodlo, postep) {
  const slowa = [], dane = [];
  for (const psm of ['3', '11']) {      // układ strony, potem tekst rozproszony
    postep(psm === '3' ? 'Czytam tekst…' : 'Szukam danych…');
    const linie = await czytajTekst(zrodlo, psm), traf = znajdzDane(linie);
    for (const l of linie) for (const w of l.words) {
      if (w.h > zrodlo.height * .5) continue;
      slowa.push(poleSlowa(w, 'tekst', zrodlo)); if (traf.has(w)) dane.push(poleSlowa(w, 'dane', zrodlo));
    }
  }
  return [...scal(slowa), ...scal(dane)];
}

export const przytnij = (p, zrodlo) => { const x = Math.max(0, p.x), y = Math.max(0, p.y); return { ...p, x, y, w: Math.min(zrodlo.width, p.x + p.w) - x, h: Math.min(zrodlo.height, p.y + p.h) - y }; };
export function scal(lista) {                  // łączy powtórzenia tego samego pola
  const out = [];
  for (const p of lista.filter(p => p.w > 0 && p.h > 0).sort((a, b) => b.w * b.h - a.w * a.h)) {
    const t = out.find(o => { const w = Math.min(o.x + o.w, p.x + p.w) - Math.max(o.x, p.x), h = Math.min(o.y + o.h, p.y + p.h) - Math.max(o.y, p.y); return w > 0 && h > 0 && w * h > .6 * p.w * p.h; });
    if (!t) { out.push({ ...p }); continue; }
    const x = Math.min(t.x, p.x), y = Math.min(t.y, p.y);
    Object.assign(t, { w: Math.max(t.x + t.w, p.x + p.w) - x, h: Math.max(t.y + t.h, p.y + p.h) - y, x, y });
  }
  return out;
}

// ---------- zamazywanie ----------
// Zwykłe lekkie rozmycie da się czasem odwrócić, więc najpierw uśredniamy do kilku kolorów,
// a dopiero potem wygładzamy. Szczegółów pod spodem nie ma w zapisanym pliku.
const male = document.createElement('canvas');
export function zamaz(ctx, zrodlo, p, styl = 'rozmycie') {
  const x = Math.floor(p.x), y = Math.floor(p.y), w = Math.ceil(p.w) + 1, h = Math.ceil(p.h) + 1;
  if (styl === 'czarny') { ctx.fillStyle = '#000'; ctx.fillRect(x, y, w, h); return; }
  const bok = Math.min(w, h), kom = p.typ === 'twarz' || p.typ === 'reczne' ? Math.max(bok / 5, 12) : bok * 1.5;
  const n = Math.max(1, Math.round(w / kom)), m = Math.max(1, Math.round(h / kom)), piks = zrodlo.getContext('2d').getImageData(x, y, w, h).data;
  const sumy = new Float64Array(n * m * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const q = (j * w + i) * 4; if (!piks[q + 3]) continue;
    const k = (Math.floor(j * m / h) * n + Math.floor(i * n / w)) * 4;
    sumy[k] += piks[q]; sumy[k + 1] += piks[q + 1]; sumy[k + 2] += piks[q + 2]; sumy[k + 3]++;
  }
  male.width = n; male.height = m;
  const mc = male.getContext('2d'), id = mc.createImageData(n, m);
  for (let k = 0; k < sumy.length; k += 4) { const c = sumy[k + 3] || 1; id.data.set([sumy[k] / c, sumy[k + 1] / c, sumy[k + 2] / c, 255], k); }
  mc.putImageData(id, 0, 0);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(male, 0, 0, n, m, x, y, w, h);
}
