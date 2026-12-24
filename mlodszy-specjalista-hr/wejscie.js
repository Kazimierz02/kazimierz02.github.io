// Animacja wejścia: drzwi biura, lampy zapalane rząd po rzędzie, ekrany startujące w rytm muzyki.
// Czysta funkcja czasu: rysuj(ctx, W, H, t, imie). t w sekundach, to samo t co w pliku dzwiek/wejscie.mp3.
// Tryb film (strona ../biuro/): na dużym ekranie stoi odtwarzacz YouTube, a światła idą za czasem piosenki (film.s) i jej pulsem.
(() => {
  const TAKT = 60 / 110 * 4, RIFF = 2, FINAL = RIFF + 3 * TAKT, LAMPY = [.85, 1.15, 1.45, 1.75], ZOOM = 10.2, KONIEC = 11.2;
  const PW = 2.2, WYS = 3.2, GL = 10;                       // pół szerokości, wysokość i głębokość pokoju w metrach
  const ogr = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), plyn = x => (x = ogr(x)) * x * (3 - 2 * x), wyj = x => 1 - (1 - ogr(x)) ** 3, mix = (a, b, f) => a + (b - a) * f;
  const kol = (a, b, f) => `rgb(${a.map((v, i) => Math.round(mix(v, b[i], ogr(f)))).join()})`;
  const MIETA = [226, 240, 234], NIEB = '#1c4fc4', MARKER = '#ffe68a', CIEMNY = '#12322c', NAGL = 'Nagl,system-ui,sans-serif', TEKST = 'Tekst,system-ui,sans-serif';
  const los = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

  // napisy: własny tekst na dużym ekranie, używa go finał rekrutacji (final.js)
  function rysuj(c, W, H, t, imie = '', film = null, napisy = null) {
    const s0 = film ? film.s : t, lampy = film?.lampy || LAMPY, takt0 = film?.wejscie ?? RIFF;
    const f0 = Math.min(1.27 * W, 1.22 * H), start = f0 * 1.5 / (H * .57 - Math.min(132, H * .2));  // próg drzwi tuż nad przyciskiem
    const droga = film ? 4.4 : 7.7, idz = plyn((t - .45) / droga), zz = film ? 0 : plyn((t - ZOOM) / .95) ** 1.15, cz = film ? mix(-start, 5.9, idz) : mix(mix(-start, 4.75, idz) + .22 * plyn((t - 7.8) / 2.4), GL - .75, zz), krok = Math.sin(Math.PI * ogr((t - .45) / droga)) * (1 - zz);
    const cy = 1.5 + Math.sin(t * 9) * .012 * krok + zz * .72, cx = Math.sin(t * 4.5) * .01 * krok, hy = film ? mix(H * .43, Math.max(H * .43, f0 * 1.66 / (GL - 5.9) + (H < 480 ? 22 : 14)), idz) : mix(H * .43, H * .5, zz), P = (X, Y, Z) => { const d = Math.max(.04, Z - cz); return [W / 2 + f0 * (X - cx) / d, hy - f0 * (Y - cy) / d]; };
    const pole = (kolor, ...p) => { c.fillStyle = kolor; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
    const kreska = (a, b, kolor, g = 1) => { c.strokeStyle = kolor; c.lineWidth = g; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); };
    // na riff światło przygasa i zostają ekrany z listwami; każde uderzenie w takt lekko rozjaśnia pokój
    const wTakcie = film ? film.puls : t > RIFF && t < FINAL ? 1 - ((t - RIFF) / (TAKT / 4)) % 1 : 0, scena = film ? 1 - .72 * plyn((s0 - takt0) / .3) + .24 * wTakcie ** 2 : 1 - .7 * plyn((t - RIFF + .1) / .45) + .13 * wTakcie ** 3 + .16 * plyn((t - FINAL) / .3) * (1 + .8 * (1 - ogr((t - FINAL) / .9)));
    // lampa mruga dwa razy i zostaje zapalona
    const lampa = i => { const q = s0 - lampy[i]; return q < 0 ? 0 : q < .05 ? 1 : q < .1 ? .25 : q < .15 ? .9 : q < .19 ? .5 : 1; };
    const jasno = z => { let s = 0; for (let i = 0; i < 4; i++) s += lampa(i) * Math.exp(-(((z - 1.3 - i * 2.45) / 2.1) ** 2)); return ogr(s, 0, 1) * scena; };
    c.clearRect(0, 0, W, H); c.fillStyle = '#06110e'; c.fillRect(0, 0, W, H);

    // ---------- pokój, w paskach co 0,5 m ----------
    const przy = cz + .06;
    for (let z = GL - .5; z >= 0; z -= .5) {
      const b = z + .5; if (b <= przy) continue; const a = Math.max(z, przy), j = jasno(z + .25);
      const [x1, s1] = P(-PW, WYS, a), [x2, s2] = P(-PW, WYS, b), [x3, p1] = P(PW, 0, a), [x4, p2] = P(PW, 0, b), z1 = .6;
      pole(kol([9, 24, 21], [214, 231, 224], j), [x1, s1], [x3, s1], [x4, s2], [x2, s2]);
      pole(kol([7, 19, 16], [160, 190, 179], j), [x1, p1], [x3, p1], [x4, p2], [x2, p2]);
      for (const [q1, q2] of [[x1, x2], [x3, x4]]) pole(kol([8, 22, 19], [190, 214, 205], j), [q1, s1], [q2, s2], [q2, p2], [q1, p1]);
    }
    c.lineWidth = 1; const siatka = z => `rgba(255,255,255,${(.07 + .3 * jasno(z)).toFixed(3)})`;
    for (let z = Math.ceil(Math.max(przy + .1, .5) * 2) / 2; z <= GL; z += .5) kreska(P(-PW, 0, z), P(PW, 0, z), siatka(z));
    for (let x = -2; x <= 2; x += .5) for (let z = Math.max(przy, 0); z < GL; z += 2) kreska(P(x, 0, z), P(x, 0, Math.min(GL, z + 2)), siatka(z + 1));
    // regały z segregatorami na obu ścianach
    const BARWY = [[28, 79, 196], [163, 36, 122], [18, 50, 44], [255, 230, 138], [255, 255, 255], [143, 179, 166]];
    for (const s of [-1, 1]) for (let z = 7.9; z >= 1; z -= .3) {
      if (z < przy + .12) continue; const j = jasno(z);
      for (let k = 0; k < 4; k++) {
        const y = .45 + k * .56, n = Math.round(z * 10) + k * 97 + (s > 0 ? 511 : 0); if (los(n) < .16) continue; const h = .34 + los(n + 3) * .08, br = BARWY[Math.floor(los(n + 1) * 6)];
        const X = s * (PW - .02), a = P(X, y, z), b = P(X, y + h, z), d = P(X, y + h, z + .23), e = P(X, y, z + .23);
        pole(kol(br.map(v => v * .1 + 6), br.map(v => v * .93), j), a, b, d, e);
        pole(kol([14, 30, 26], br[0] > 200 ? [60, 90, 82] : [240, 246, 243], j), P(X, y + h * .62, z + .06), P(X, y + h * .85, z + .06), P(X, y + h * .85, z + .17), P(X, y + h * .62, z + .17));
      }
    }
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) for (let z = Math.max(przy, .9); z < 8.1; z += 1.8) { const y = .41 + k * .56, X = s * (PW - .02), k2 = Math.min(8.1, z + 1.8); pole(kol([5, 14, 12], [120, 152, 141], jasno((z + k2) / 2)), P(X, y, z), P(X, y + .04, z), P(X, y + .04, k2), P(X, y, k2)); }
    // listwy świetlne przy podłodze i suficie: co uderzenie zapala się kolejny odcinek w głąb
    for (let i = 0; i < 10; i++) { const o = ogr((s0 - takt0 - i * .27) / .12); if (!o || i + 1 < przy) continue; const a = Math.max(i, przy), b = i + 1, moc = o * (.62 + .38 * wTakcie); for (const s of [-1, 1]) for (const [y, gr] of [[.03, .05], [WYS - .09, .05]]) { const X = s * (PW - .015); pole(`rgba(96,150,255,${(.2 * moc).toFixed(3)})`, P(X, y - .07, a), P(X, y + gr + .09, a), P(X, y + gr + .09, b), P(X, y - .07, b)); pole(`rgba(196,219,255,${moc.toFixed(3)})`, P(X, y, a), P(X, y + gr, a), P(X, y + gr, b), P(X, y, b)); } }
    // lampy sufitowe
    for (let i = 3; i >= 0; i--) { const z = 1.3 + i * 2.45, l = lampa(i); if (z - .45 < przy) continue; const q = [P(-1, WYS - .02, z - .4), P(1, WYS - .02, z - .4), P(1, WYS - .02, z + .4), P(-1, WYS - .02, z + .4)]; if (l) { c.save(); c.shadowColor = 'rgba(240,255,248,.9)'; c.shadowBlur = 34 * l * scena; } pole(kol([20, 42, 37], [255, 255, 252], l * (.25 + .75 * scena)), ...q); if (l) c.restore(); }

    // ---------- ściana z ekranami ----------
    const js = jasno(GL - .3), [lx, ly] = P(-PW, WYS, GL), [px, py] = P(PW, 0, GL); c.fillStyle = kol([10, 27, 23], [203, 223, 215], js); c.fillRect(lx, ly, px - lx, py - ly);
    const ekran = (X, Y, w, h, z, wl, tresc, log = w * 100) => {             // prostokąt w metrach, treść w jednostkach 1/100 m
      const [x1, y1] = P(X - w / 2, Y + h / 2, z), s = f0 / Math.max(.04, z - cz) * w / log; c.save(); c.translate(x1, y1); c.scale(s, s);
      const Q = log, R = h * log / w; c.fillStyle = '#0b1d19'; c.fillRect(-3, -3, Q + 6, R + 6);
      if (wl > 0) { const o = plyn(wl / .16); if (js) { c.shadowColor = `rgba(170,205,255,${.55 * o})`; c.shadowBlur = 26; } c.fillStyle = '#e2f0ea'; const h2 = R * mix(.02, 1, o); c.fillRect(0, (R - h2) / 2, Q, h2); c.shadowBlur = 0; c.shadowColor = 'transparent'; if (o >= 1) { c.beginPath(); c.rect(0, 0, Q, R); c.clip(); tresc(Q, R); } }
      c.restore();
    };
    const kratka = (Q, R, d = 10) => { c.strokeStyle = '#cde2d9'; c.lineWidth = .5; c.beginPath(); for (let x = d; x < Q; x += d) { c.moveTo(x, 0); c.lineTo(x, R); } for (let y = d; y < R; y += d) { c.moveTo(0, y); c.lineTo(Q, y); } c.stroke(); };
    const napis = (s, x, y, r, k = CIEMNY, w = 700, ga = 'center', fnt = NAGL) => { c.font = `${w} ${r}px ${fnt}`; c.fillStyle = k; c.textAlign = ga; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); };
    const poz = i => film ? s0 - film.ekrany[i - 1] : t - (RIFF + i * TAKT / 2), gotowe = (Q, R, a, n) => { const ok = a > .75; c.fillStyle = ok ? MARKER : '#fff'; c.fillRect(0, R - 17, Q, 17); napis(ok ? n + ': OK' : n, Q / 2, R - 5, 10.5, CIEMNY, 650, 'center', TEKST); };
    // duży ekran: linia rośnie przez cały riff, na finałowym akordzie wchodzi powitanie
    if (film) {
      const [x1, y1] = P(-1.5, 2.32 + .84, GL - .02), [x2, y2] = P(1.5, 2.32 - .84, GL - .02), rm = f0 * .035 / (GL - cz); c.save(); c.shadowColor = `rgba(170,205,255,${(.45 + .4 * film.puls).toFixed(3)})`; c.shadowBlur = 30; c.fillStyle = '#050d0b'; c.fillRect(x1 - rm, y1 - rm, x2 - x1 + 2 * rm, y2 - y1 + 2 * rm); c.restore(); film.ekran = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
    } else ekran(0, 2.22, 3.3, 1.42, GL - .02, poz(0), (Q, R) => {
      kratka(Q, R); const g = t - FINAL, w = [[0, .8], [.13, .68], [.24, .74], [.38, .47], [.5, .55], [.66, .26], [.8, .33], [1, .1]], f = ogr((t - RIFF - .1) / (FINAL - RIFF - .35)), blad = g > 0 ? .16 + .84 * (1 - ogr(g / .25)) : 1;
      c.globalAlpha = blad; c.strokeStyle = NIEB; c.lineWidth = 3.4; c.lineJoin = c.lineCap = 'round'; c.beginPath(); let kon = [0, .8]; w.forEach(([x, y], i) => { if (!i) return c.moveTo(x * Q, y * R); const [x0, y0] = w[i - 1]; if (x0 >= f) return; const q = ogr((f - x0) / (x - x0)); kon = [mix(x0, x, q), mix(y0, y, q)]; c.lineTo(kon[0] * Q, kon[1] * R); }); c.stroke();
      c.fillStyle = NIEB; c.beginPath(); c.arc(kon[0] * Q, kon[1] * R, 5, 0, 7); c.fill(); c.globalAlpha = 1;
      if (g <= 0) { const n = Math.floor(ogr((t - RIFF) / (FINAL - RIFF)) * 100); napis(n + '%', 14, 34, 25, CIEMNY, 750, 'left'); napis(napisy?.start || 'Uruchamiam biuro', 14, 49, 10, '#3d5a52', 500, 'left', TEKST); return; }
      const l1 = napisy ? napisy.l1 : imie ? 'Cześć,' : 'Cześć!', l2 = napisy ? napisy.l2 : imie ? imie + '!' : '', skok = 1 + .16 * (1 - wyj(g / .3)); let r = l2 ? 47 : 62; c.font = `700 ${r}px ${NAGL}`; const sz = Math.max(c.measureText(l1).width, c.measureText(l2).width); if (sz > Q * .86) r *= Q * .86 / sz;
      c.save(); c.translate(Q / 2, R * .5); c.scale(skok, skok); c.font = `700 ${r}px ${NAGL}`; if (l2) { const s2 = c.measureText(l2).width + r * .22; c.fillStyle = MARKER; c.fillRect(-s2 / 2, r * .07, s2 * plyn((g - .18) / .4), r * .84); napis(l1, 0, -r * .12, r); napis(l2, 0, r * .76, r); } else napis(l1, 0, r * .3, r); c.restore();
      if (g > .5) { c.globalAlpha = ogr((g - .5) / .3); napis(napisy?.pod || 'Wszystko gotowe do pracy', Q / 2, R - 11, 10.5, '#3d5a52', 600, 'center', TEKST); c.globalAlpha = 1; }
    });
    // odbicie dużego ekranu na podłodze
    if (film || t > RIFF) { const o = (film ? .55 + .45 * film.puls : plyn((t - RIFF) / .5)) * (1 - zz), [ax, ay] = P(-1.5, 0, GL), [bx] = P(1.5, 0, GL), dol = P(0, 0, Math.max(przy + 1.2, cz + 1.6))[1], gr = c.createLinearGradient(0, ay, 0, dol); gr.addColorStop(0, `rgba(205,232,255,${.2 * o})`); gr.addColorStop(1, 'rgba(205,232,255,0)'); const r = (bx - ax) * .35; pole(gr, [ax, ay], [bx, ay], [bx + r, dol], [ax - r, dol]); }
    // biurko i trzy monitory
    const bl = kol([12, 30, 26], [250, 252, 251], js), bc = kol([7, 19, 16], [196, 214, 207], js); pole(bl, P(-1.75, .78, 8.55), P(1.75, .78, 8.55), P(1.75, .78, 9.5), P(-1.75, .78, 9.5)); pole(bc, P(-1.75, .78, 8.55), P(1.75, .78, 8.55), P(1.75, .72, 8.55), P(-1.75, .72, 8.55));
    for (const s of [-1.65, 1.6]) pole(bc, P(s, .72, 8.6), P(s + .05, .72, 8.6), P(s + .05, 0, 8.6), P(s, 0, 8.6));
    for (const x of film ? [-.82, 0, .82] : [-1.1, 0, 1.1]) pole('#0b1d19', P(x - .04, .9, 9.1), P(x + .04, .9, 9.1), P(x + .04, .78, 9.1), P(x - .04, .78, 9.1));
    const mx = film ? .82 : 1.1, mw = film ? .74 : .92, my = film ? 1.13 : 1.17, a1 = poz(1), a2 = poz(2), a3 = poz(3);
    ekran(-mx, my, mw, mw * .674, 9.08, a1, (Q, R) => { c.fillStyle = '#fff'; c.fillRect(0, 0, Q, R); for (let i = 0; i < 5; i++) { const q = ogr((a1 - .15 - i * .1) / .2); c.fillStyle = i ? '#94a5a0' : CIEMNY; c.fillRect(8, 8 + i * 7.4, (Q - 16) * [.6, .95, .8, .9, .5][i] * q, i ? 2.6 : 4); } gotowe(Q, R, a1, 'Oferta'); }, 92);
    ekran(0, my, mw, mw * .674, 9.08, a2, (Q, R) => { c.fillStyle = '#fff'; c.fillRect(0, 0, Q, R); for (let i = 0; i < 3; i++) { const q = wyj((a2 - .12 - i * .14) / .25), x = 9 + i * 26; c.save(); c.globalAlpha = q; c.translate(0, (1 - q) * 12); c.fillStyle = '#e2f0ea'; c.fillRect(x, 6, 21, 34); c.fillStyle = '#b9cbc4'; c.fillRect(x + 3, 10, 12, 4); c.fillStyle = '#94a5a0'; for (let k = 0; k < 4; k++) c.fillRect(x + 3, 18 + k * 5, 15 - k * 2, 2); c.restore(); } gotowe(Q, R, a2, 'CV'); }, 92);
    ekran(mx, my, mw, mw * .674, 9.08, a3, (Q, R) => { c.fillStyle = '#fff'; c.fillRect(0, 0, Q, R); const q = wyj((a3 - .1) / .9), x = Q / 2, y = 38; c.lineWidth = 6; c.lineCap = 'butt'; c.strokeStyle = '#e3ebe8'; c.beginPath(); c.arc(x, y, 27, Math.PI, 0); c.stroke(); c.strokeStyle = NIEB; c.beginPath(); c.arc(x, y, 27, Math.PI, Math.PI * (1 + q)); c.stroke(); napis(Math.round(q * 100), x, y, 17, CIEMNY, 750); gotowe(Q, R, a3, 'Scoring'); }, 92);

    // ---------- ściana z drzwiami (przed wejściem) ----------
    if (cz < -.08) {
      const DW = .56, DH = 2.12, [a, g] = P(-DW, DH, 0), [b, d] = P(DW, 0, 0), s = f0 / -cz; c.fillStyle = kol(MIETA, MIETA, 1);
      c.beginPath(); c.rect(0, 0, W, H); c.rect(a, g, b - a, d - g); c.fill('evenodd');
      c.save(); c.beginPath(); c.rect(0, 0, W, H); c.rect(a, g, b - a, d - g); c.clip('evenodd'); c.strokeStyle = '#cde2d9'; c.lineWidth = 1; c.beginPath(); const sk = s * .22; for (let x = W / 2 % sk; x < W; x += sk) { c.moveTo(x, 0); c.lineTo(x, H); } for (let y = d % sk; y < H; y += sk) { c.moveTo(0, y); c.lineTo(W, y); } c.stroke();
      c.fillStyle = '#c3dacf'; c.fillRect(0, d, W, H); c.restore();
      c.strokeStyle = CIEMNY; c.lineWidth = s * .055; c.beginPath(); c.moveTo(a - s * .027, d); c.lineTo(a - s * .027, g - s * .027); c.lineTo(b + s * .027, g - s * .027); c.lineTo(b + s * .027, d); c.stroke();
      // skrzydło na zawiasach po lewej, otwiera się do środka
      const o = plyn((t - .16) / .85) * 1.62, kx = Math.cos(o), kz = Math.sin(o), D = (u, y) => P(-DW + 2 * DW * u * kx, y, 2 * DW * u * kz), cien = 1 - .35 * Math.sin(Math.min(o, 1.57));
      pole(kol([0, 0, 0], [28, 79, 196], cien), D(0, DH), D(1, DH), D(1, 0), D(0, 0)); pole(kol([28, 60, 130], [205, 224, 250], 1 - Math.min(1, o * 1.4)), D(.16, 1.9), D(.84, 1.9), D(.84, 1.18), D(.16, 1.18));
      if (o < .02) { const [tx, ty] = D(.5, 1.6), n = imie || 'HR', max = s * .68; let r = s * .19; c.font = `700 ${r}px ${NAGL}`; if (c.measureText(n).width > max) r *= max / c.measureText(n).width; napis(n, tx, ty + s * .02, r); if (imie) napis('Specjalistka HR', tx, ty + s * .16, s * .078, '#3d5a52', 600, 'center', TEKST); }
      const kl = o < .02 ? Math.sin(Math.PI * ogr(t / .2)) * .05 : 0; if (cz < -.7) { c.lineCap = 'round'; c.lineWidth = s * .035; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(...D(.9, 1.02)); c.lineTo(...D(.77, 1.02 - kl)); c.stroke(); }
    }
    if (zz > .75) { c.globalAlpha = ogr((zz - .75) / .25); c.fillStyle = '#e2f0ea'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
  }
  globalThis.wejscie = { rysuj, FINAL, KONIEC };
})();
