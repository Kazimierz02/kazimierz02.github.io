import { znajdzDane } from './dane.js';
const $ = id => document.getElementById(id);
const MAX = 2800;                       // bezpieczny rozmiar płótna dla Safari na iPhonie
const zrodlo = document.createElement('canvas');
const wynik = $('wynik'), nakladka = $('nakladka');
let pola = [], cofanie = [], widok = { twarz: true, dane: true, tekst: false }, styl = 'rozmycie', praca = 0;
let faceapi, ocr;

const aktywne = () => pola.filter(p => !p.off && (p.typ === 'reczne' || widok[p.typ]));

// ---------- wczytanie: rysowanie na płótnie gubi EXIF, w tym lokalizację GPS ----------
async function wczytaj(plik) {
  const url = URL.createObjectURL(plik), img = new Image();
  img.src = url;
  try { await img.decode(); } finally { URL.revokeObjectURL(url); }
  const s = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
  for (const c of [zrodlo, wynik, nakladka]) { c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s); }
  zrodlo.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, zrodlo.width, zrodlo.height);
}

// ---------- twarze ----------
async function szukajTwarzy() {
  if (!faceapi) {
    const f = await import('./vendor/face/face-api.esm.js');
    await f.tf.ready();
    await f.nets.ssdMobilenetv1.loadFromUri('./vendor/face');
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
      znalezione.push(przytnij({ x: x + (b.x - px) / s, y: y + (b.y - pg) / s, w: (b.width + 2 * px) / s, h: (b.height + pg + pd) / s, typ: 'twarz' }));
    }
  }
  return scal(znalezione);
}

// ---------- tekst ----------
async function szukajTekstu(postep) {
  if (!ocr) {
    const T = (await import('./vendor/ocr/tesseract.esm.min.js')).default, baza = new URL('./vendor/ocr/', location.href).href;
    ocr = await T.createWorker('pol', 1, { workerPath: baza + 'worker.min.js', corePath: baza.slice(0, -1), langPath: baza.slice(0, -1), workerBlobURL: false });
  }
  const slowa = [], dane = [];
  for (const psm of ['3', '11']) {      // układ strony, potem tekst rozproszony
    postep(psm === '3' ? 'Czytam tekst…' : 'Szukam danych…');
    await ocr.setParameters({ tessedit_pageseg_mode: psm });
    const { data } = await ocr.recognize(zrodlo, {}, { blocks: true, text: false });
    const linie = (data.blocks || []).flatMap(b => b.paragraphs).flatMap(p => p.lines).map(l => ({
      words: l.words.filter(w => w.confidence > 15 && /[\p{L}\d]/u.test(w.text)).map(w => ({ text: w.text, x: w.bbox.x0, y: w.bbox.y0, w: w.bbox.x1 - w.bbox.x0, h: w.bbox.y1 - w.bbox.y0 }))
    })).filter(l => l.words.length);
    const traf = znajdzDane(linie), pole = (w, typ) => { const m = Math.max(3, w.h * .18); return przytnij({ x: w.x - m, y: w.y - m, w: w.w + 2 * m, h: w.h + 2 * m, typ }); };
    for (const l of linie) for (const w of l.words) {
      if (w.h > zrodlo.height * .5) continue;
      slowa.push(pole(w, 'tekst')); if (traf.has(w)) dane.push(pole(w, 'dane'));
    }
  }
  return [...scal(slowa), ...scal(dane)];
}

const przytnij = p => { const x = Math.max(0, p.x), y = Math.max(0, p.y); return { ...p, x, y, w: Math.min(zrodlo.width, p.x + p.w) - x, h: Math.min(zrodlo.height, p.y + p.h) - y }; };
function scal(lista) {                  // łączy powtórzenia tego samego pola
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
function zamaz(ctx, p) {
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
function rysuj() {
  const ctx = wynik.getContext('2d');
  ctx.drawImage(zrodlo, 0, 0);
  aktywne().forEach(p => zamaz(ctx, p));
  ramki();
  for (const t of ['twarz', 'dane', 'tekst']) {
    $('n-' + t).textContent = pola.filter(p => p.typ === t && !p.off).length;
    $('t-' + t).setAttribute('aria-pressed', widok[t]);
  }
  $('cofnij').disabled = !cofanie.length;
  $('styl').textContent = styl === 'czarny' ? 'Czarne pola' : 'Rozmycie';
}
function ramki(nowe) {
  const c = nakladka.getContext('2d'), g = nakladka.width / nakladka.clientWidth;
  c.clearRect(0, 0, nakladka.width, nakladka.height);
  c.lineWidth = 1.5 * g; c.strokeStyle = '#ffd60a';
  aktywne().forEach(p => c.strokeRect(p.x, p.y, p.w, p.h));
  if (nowe) { c.fillStyle = 'rgba(255,214,10,.35)'; c.fillRect(nowe.x, nowe.y, nowe.w, nowe.h); c.strokeRect(nowe.x, nowe.y, nowe.w, nowe.h); }
}

// ---------- dotyk: przeciągnięcie dodaje pole, stuknięcie usuwa ----------
let start = null;
const punkt = e => { const r = nakladka.getBoundingClientRect(); return { x: (e.clientX - r.left) * nakladka.width / r.width, y: (e.clientY - r.top) * nakladka.height / r.height }; };
const prostokat = (a, b) => przytnij({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y), typ: 'reczne' });
nakladka.addEventListener('pointerdown', e => { if (!e.isPrimary || praca) return; start = punkt(e); nakladka.setPointerCapture(e.pointerId); });
nakladka.addEventListener('pointermove', e => { if (start && e.isPrimary) ramki(prostokat(start, punkt(e))); });
nakladka.addEventListener('pointercancel', () => { start = null; ramki(); });
nakladka.addEventListener('pointerup', e => {
  if (!start || !e.isPrimary) return;
  const k = punkt(e), p = prostokat(start, k), g = nakladka.width / nakladka.clientWidth; start = null;
  if (Math.max(p.w, p.h) < 10 * g) {
    const m = 6 * g, t = aktywne().filter(q => k.x > q.x - m && k.x < q.x + q.w + m && k.y > q.y - m && k.y < q.y + q.h + m).sort((a, b) => a.w * a.h - b.w * b.h)[0];
    if (t) { t.off = true; cofanie.push(() => { t.off = false; }); }
  } else if (Math.min(p.w, p.h) > 4 * g) { pola.push(p); cofanie.push(() => { pola = pola.filter(q => q !== p); }); }
  rysuj();
});

// ---------- przebieg ----------
function status(tekst, blad) { $('status').textContent = tekst; $('status').classList.toggle('blad', !!blad); }
function zajete(b) { praca = b; document.body.classList.toggle('praca', !!b); $('zapisz').disabled = !!b; }
async function nowe(plik) {
  if (!plik || praca) return;
  zajete(1); $('start').hidden = true; $('edytor').hidden = false;
  pola = []; cofanie = []; const bledy = [];
  try {
    status('Otwieram zdjęcie…');
    try { await wczytaj(plik); } catch { $('start').hidden = false; $('edytor').hidden = true; $('blad').textContent = 'Nie udało się otworzyć tego pliku. Wybierz zdjęcie JPG, PNG lub HEIC.'; return; }
    $('blad').textContent = ''; rysuj();
    status('Szukam twarzy… Za pierwszym razem trwa to dłużej.');
    try { pola.push(...await szukajTwarzy()); } catch (e) { console.error(e); bledy.push('twarzy'); }
    rysuj();
    try { pola.push(...await szukajTekstu(status)); } catch (e) { console.error(e); bledy.push('tekstu'); }
    rysuj();
    if (bledy.length) status(`Nie udało się sprawdzić ${bledy.join(' i ')}. Zaznacz te miejsca palcem.`, true);
    else status('Sprawdź całe zdjęcie. Przeciągnij palcem, aby zamazać, stuknij pole, aby je usunąć.');
  } finally { zajete(0); }
}
for (const id of ['aparat', 'galeria']) $(id).addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; nowe(f); });
for (const t of ['twarz', 'dane', 'tekst']) $('t-' + t).addEventListener('click', () => { widok[t] = !widok[t]; rysuj(); });
$('styl').addEventListener('click', () => { styl = styl === 'czarny' ? 'rozmycie' : 'czarny'; rysuj(); });
$('cofnij').addEventListener('click', () => { cofanie.pop()?.(); rysuj(); });
$('nowe').addEventListener('click', () => {
  if (praca) return;
  pola = []; cofanie = []; for (const c of [zrodlo, wynik, nakladka]) c.width = c.height = 1;
  $('edytor').hidden = true; $('start').hidden = false;
});
$('zapisz').addEventListener('click', async () => {
  const blob = await new Promise(r => wynik.toBlob(r, 'image/jpeg', .9));
  if (!blob) return status('Nie udało się zapisać zdjęcia. Spróbuj ponownie.', true);
  const plik = new File([blob], 'zdjecie-zamazane.jpg', { type: 'image/jpeg' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [plik] })) {
    try { await navigator.share({ files: [plik] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = plik.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
});
addEventListener('resize', () => { if (!$('edytor').hidden) ramki(); });
