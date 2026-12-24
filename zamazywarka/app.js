import { szukajTwarzy, szukajTekstu, zamaz, przytnij } from './silnik.js';
const $ = id => document.getElementById(id);
const MAX = 2800;                       // bezpieczny rozmiar płótna dla Safari na iPhonie
const zrodlo = document.createElement('canvas');
const wynik = $('wynik'), nakladka = $('nakladka');
let pola = [], cofanie = [], widok = { twarz: true, dane: true, tekst: false }, styl = 'rozmycie', praca = 0;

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

// ---------- podgląd ----------
function rysuj() {
  const ctx = wynik.getContext('2d');
  ctx.drawImage(zrodlo, 0, 0);
  aktywne().forEach(p => zamaz(ctx, zrodlo, p, styl));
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
const prostokat = (a, b) => przytnij({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y), typ: 'reczne' }, zrodlo);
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
    try { pola.push(...await szukajTwarzy(zrodlo)); } catch (e) { console.error(e); bledy.push('twarzy'); }
    rysuj();
    try { pola.push(...await szukajTekstu(zrodlo, status)); } catch (e) { console.error(e); bledy.push('tekstu'); }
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
