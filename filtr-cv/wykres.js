// Wykres liniowy: jeden punkt = jedno wymaganie, wysokość = w jakim stopniu CV je spełnia.
const NS = 'http://www.w3.org/2000/svg';
const s = (tag, wl = {}, ...dz) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(wl)) e.setAttribute(k, v); e.append(...dz); return e; };

/** punkty: [{ v: 0..1, pewny, musi, nr }]. maly = wersja do listy kandydatów. */
export function wykres(punkty, { szer, maly = false, opis = '', wybrany = 0, naWybor } = {}) {
  const W = Math.max(200, szer), H = maly ? 64 : 236, L = maly ? 6 : 50, P = maly ? 6 : 14, G = maly ? 8 : 34, D = maly ? 8 : 30, n = punkty.length;
  const odst = n > 1 ? (W - L - P - 16) / (n - 1) : 0, x = i => n > 1 ? L + 8 + i * odst : L + (W - L - P) / 2, y = v => G + (1 - v) * (H - G - D), ile = punkty.filter(p => p.musi).length;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': opis, class: maly ? 'lin maly' : 'lin' });
  for (const v of maly ? [0, 1] : [0, .5, 1]) {
    svg.append(s('line', { x1: L, x2: W - P, y1: y(v), y2: y(v), class: 'siatka' }));
    if (!maly) svg.append(s('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end' }, `${v * 100}%`));
  }
  if (ile && ile < n) {                                   // granica: konieczne | mile widziane
    const g = (x(ile - 1) + x(ile)) / 2; svg.append(s('line', { x1: g, x2: g, y1: maly ? G - 4 : 12, y2: H - D + 4, class: 'granica' }));
    if (!maly) { const wasko = g - L < 74, wasko2 = W - P - g < 96; if (!wasko) svg.append(s('text', { x: g - 8, y: 20, 'text-anchor': 'end' }, 'Konieczne')); svg.append(s('text', { x: g + 8, y: 20 }, wasko2 ? 'Mile' : 'Mile widziane')); }
  } else if (!maly) svg.append(s('text', { x: L, y: 20 }, ile ? 'Konieczne' : 'Mile widziane'));
  const kursor = s('line', { y1: G - 6, y2: H - D, class: 'kursor' }); if (!maly) svg.append(kursor);
  if (n > 1) svg.append(s('polyline', { points: punkty.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' '), class: 'linia' }));
  const kolka = punkty.map((p, i) => { const c = s('circle', { cx: x(i), cy: y(p.v), r: maly ? 3 : 5.5, class: p.pewny ? 'pkt' : 'pkt pusty' }); svg.append(c); return c; });
  if (maly) return svg;
  const co = Math.max(1, Math.ceil(20 / (odst || 20))), nry = punkty.map((p, i) => { const t = s('text', { x: x(i), y: H - 8, 'text-anchor': 'middle' }, String(p.nr)); if (i % co) t.setAttribute('visibility', 'hidden'); svg.append(t); return t; });
  let akt = -1;
  const wybierz = i => { if (i === akt) return; akt = i; kursor.setAttribute('x1', x(i)); kursor.setAttribute('x2', x(i)); kolka.forEach((c, j) => { c.setAttribute('r', j === i ? 8 : 5.5); }); nry.forEach((t, j) => { t.setAttribute('class', j === i ? 'tu' : ''); if (co > 1) t.setAttribute('visibility', j === i || (!(j % co) && Math.abs(j - i) >= co) ? 'visible' : 'hidden'); }); naWybor?.(i); };
  const zDotyku = e => { const r = svg.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width; wybierz(n > 1 ? Math.max(0, Math.min(n - 1, Math.round((px - L - 8) / odst))) : 0); };
  svg.addEventListener('mousedown', e => e.preventDefault()); svg.addEventListener('pointerdown', zDotyku); svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) zDotyku(e); });
  svg.tabIndex = 0; svg.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); wybierz(Math.max(0, Math.min(n - 1, akt + k))); } });
  wybierz(wybrany); return svg;
}
