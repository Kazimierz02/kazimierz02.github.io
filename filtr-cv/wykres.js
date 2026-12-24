// Wykres liniowy. Wysokość punktu = w jakim stopniu CV spełnia kategorię albo wymaganie.
const NS = 'http://www.w3.org/2000/svg';
const s = (tag, wl = {}, ...dz) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(wl)) e.setAttribute(k, v); e.append(...dz); return e; };

/** punkty: [{ v: 0..1, podpis, pusty }]; pusty = wymaganie mile widziane. klik(i) opcjonalnie. */
export function wykres(punkty, { szer, wys = 96, opis = '', klik } = {}) {
  const W = Math.max(220, szer), n = punkty.length, B = 14, odst = n > 1 ? (W - 2 * B) / (n - 1) : 0;
  const dlugie = punkty.some(p => p.podpis.length > 3), szerPod = p => p.podpis.length * 7.4, ciasno = dlugie && n > 1 && punkty.some((p, i) => i && (szerPod(p) + szerPod(punkty[i - 1])) / 2 + 8 > odst);
  const G = 26, D = ciasno ? 42 : 24, H = wys + G + D, x = i => n > 1 ? B + i * odst : W / 2, y = v => G + (1 - v) * wys;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': `${opis}: ${punkty.map(p => `${p.podpis} ${Math.round(p.v * 100)}%`).join(', ')}`, class: 'lin' });
  for (const v of [0, 1]) svg.append(s('line', { x1: 0, x2: W, y1: y(v), y2: y(v), class: 'siatka' }));
  // jedno wymaganie: linia na całą szerokość pokazuje jego poziom
  svg.append(s('polyline', { points: n > 1 ? punkty.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ') : `0,${y(punkty[0].v)} ${W},${y(punkty[0].v)}`, class: 'linia' }));
  const co = dlugie ? 1 : Math.max(1, Math.ceil(24 / (odst || 24))), wart = n < 2 || odst >= 42;
  punkty.forEach((p, i) => {
    const kotw = n > 1 && dlugie && i === 0 ? 'start' : n > 1 && dlugie && i === n - 1 ? 'end' : 'middle', px = kotw === 'start' ? 0 : kotw === 'end' ? W : x(i);
    svg.append(s('circle', { cx: x(i), cy: y(p.v), r: 5, class: p.pusty ? 'pkt pusty' : 'pkt' }));
    if (wart) svg.append(s('text', { x: x(i), y: y(p.v) - 11, 'text-anchor': n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle', dx: n > 1 && i === 0 ? -B : n > 1 && i === n - 1 ? B : 0, class: 'wart' }, `${Math.round(p.v * 100)}%`));
    if (i % co === 0) svg.append(s('text', { x: px, y: y(0) + 18 + (ciasno && i % 2 ? 18 : 0), 'text-anchor': kotw }, p.podpis));
    if (klik) { const pole = s('rect', { x: x(i) - (odst || W) / 2, y: 0, width: odst || W, height: H, class: 'pole' }); pole.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); klik(i); }); svg.append(pole); }
  });
  return svg;
}
