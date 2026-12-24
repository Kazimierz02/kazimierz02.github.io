// Wykres liniowy na papierze milimetrowym.
const NS = 'http://www.w3.org/2000/svg';
const s = (tag, wl = {}, ...dz) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(wl)) e.setAttribute(k, v); e.append(...dz); return e; };
let nr = 0;

/** punkty: [{ v: 0..100, podpis, zly }]; zly = czerwony punkt. */
export function wykres(punkty, { szer, wys = 90, opis = '', jedn = '%' } = {}) {
  const W = Math.max(200, szer), n = punkty.length, B = 16, odst = n > 1 ? (W - 2 * B) / (n - 1) : 0, id = 'krata' + (++nr);
  const pod = punkty.map(p => p.podpis.length > 18 ? p.podpis.slice(0, 17) + '…' : p.podpis), szp = t => t.length * 7.2;
  const ciasno = n > 1 && pod.some((t, i) => i && (szp(t) * (i === n - 1 ? 1 : .5) + szp(pod[i - 1]) * (i === 1 ? 1 : .5)) + 8 > odst + (i === 1 ? B : 0) + (i === n - 1 ? B : 0));
  const G = 28, D = ciasno ? 42 : 25, H = wys + G + D, x = i => n > 1 ? B + i * odst : W / 2, y = v => G + (1 - v / 100) * wys;
  const krata = s('pattern', { id, width: 10, height: 10, patternUnits: 'userSpaceOnUse', x: 0, y: G }, s('path', { d: 'M10 0H0V10', class: 'krata' }));
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': `${opis}: ${punkty.map(p => `${p.podpis} ${Math.round(p.v)}${jedn}`).join(', ')}`, class: 'lin' }, s('defs', {}, krata), s('rect', { x: 0, y: G, width: W, height: wys, fill: `url(#${id})` }));
  for (const v of [0, 100]) svg.append(s('line', { x1: 0, x2: W, y1: y(v), y2: y(v), class: 'os' }));
  svg.append(s('polyline', { points: n > 1 ? punkty.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ') : `0,${y(punkty[0].v)} ${W},${y(punkty[0].v)}`, class: 'linia', pathLength: 1 }));
  const kot = i => n < 2 ? 'middle' : i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle', kx = i => n < 2 ? W / 2 : i === 0 ? 0 : i === n - 1 ? W : x(i), co = Math.max(1, Math.ceil(40 / (odst || 40)));
  punkty.forEach((p, i) => {
    svg.append(s('circle', { cx: x(i), cy: y(p.v), r: 5.5, class: p.zly ? 'pkt zly' : 'pkt' }));
    if (i % co === 0 || i === n - 1) svg.append(s('text', { x: kx(i), y: y(p.v) - 12, 'text-anchor': kot(i), class: 'wart' }, `${Math.round(p.v)}${jedn}`));
    if (pod[i]) svg.append(s('text', { x: kx(i), y: y(0) + 18 + (ciasno && i % 2 ? 18 : 0), 'text-anchor': kot(i) }, pod[i]));
  });
  return svg;
}

/** Dwie osoby na jednym wykresie. serie: [{ nazwa, klasa, v: [0..100] }] */
export function wykresDwoch(serie, podpisy, { szer, wys = 150, opis = '' }) {
  const baza = wykres(podpisy.map((p, i) => ({ v: serie[0].v[i], podpis: p })), { szer, wys, opis: `${opis}. ${serie.map(x => `${x.nazwa}: ${podpisy.map((p, i) => `${p} ${x.v[i]}%`).join(', ')}`).join('. ')}` });
  baza.querySelectorAll('.linia,.pkt,.wart').forEach(e => e.remove());
  const n = podpisy.length, W = Math.max(200, szer), x = i => n > 1 ? 16 + i * (W - 32) / (n - 1) : W / 2;
  serie.forEach((q, j) => {                        // druga linia minimalnie niżej, żeby było widać obie, gdy się pokrywają
    const y = v => 28 + (1 - v / 100) * wys + (j ? 3 : -1);
    baza.append(s('polyline', { points: n > 1 ? q.v.map((v, i) => `${x(i)},${y(v)}`).join(' ') : `0,${y(q.v[0])} ${W},${y(q.v[0])}`, class: 'linia ' + q.klasa, pathLength: 1 }));
    q.v.forEach((v, i) => baza.append(j ? s('rect', { x: x(i) - 5, y: y(v) - 5, width: 10, height: 10, class: 'pkt ' + q.klasa }) : s('circle', { cx: x(i), cy: y(v), r: 5.5, class: 'pkt ' + q.klasa })));
  });
  return baza;
}

/** Licznik scoringu 0-100. Animację włącza rozkrec(). */
export function licznik(v, { klasa = '', opis = '' } = {}) {
  const LUK = 'M10 54A40 40 0 0 1 90 54', kreski = s('g', { class: 'kreski' });
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10), c = Math.cos(a), q = Math.sin(a), d = i % 5 ? 30 : 27; kreski.append(s('line', { x1: 50 + 33 * c, y1: 54 - 33 * q, x2: 50 + d * c, y2: 54 - d * q })); }
  return s('svg', { viewBox: '0 0 100 62', class: 'licznik ' + klasa, role: 'img', 'aria-label': `${opis}: ${v} na 100`, 'data-v': v }, s('path', { d: LUK, class: 'luk' }), s('path', { d: LUK, class: 'wypelnienie', pathLength: 100, 'stroke-dasharray': `${v} 200` }), kreski, s('text', { x: 50, y: 55, 'text-anchor': 'middle' }, String(v)));
}
export function rozkrec(box, spokojnie) {
  if (spokojnie) return;
  box.querySelectorAll('.licznik').forEach((e, i) => {
    const cel = +e.dataset.v, luk = e.querySelector('.wypelnienie'), t = e.querySelector('text'), ustaw = v => { luk.setAttribute('stroke-dasharray', `${v} 200`); t.textContent = Math.round(v); }, start = performance.now() + 250 + i * 110, T = 1500;
    ustaw(0); const klatka = teraz => { if (!e.isConnected) return; const f = Math.max(0, Math.min(1, (teraz - start) / T)), g = 1 - (1 - f) ** 3; ustaw(cel * g); if (f < 1) requestAnimationFrame(klatka); else ustaw(cel); };
    requestAnimationFrame(klatka); setTimeout(() => ustaw(cel), 250 + i * 110 + T + 1200);
  });
}
