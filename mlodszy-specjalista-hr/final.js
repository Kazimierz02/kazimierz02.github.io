// Finał rekrutacji: ta sama scena z biura, a na dużym ekranie wybrana osoba. Rysuje wejscie.js, tutaj konfetti i przebieg.
export function final(okno, { osoba, imieHr, dzwiek, spokojnie, koniec }) {
  const { rysuj, FINAL } = globalThis.wejscie, c = okno.querySelector('canvas'), g = c.getContext('2d'), STOP = 10.1, KOL = ['#1c4fc4', '#ffe68a', '#ffffff', '#a3247a', '#0a7044', '#e2f0ea']; let W, H, start = null, zyje = true, gotowe = false, t = 0;
  const napisy = { l1: 'Mamy to!', l2: osoba, pod: 'Rekrutacja zakończona', start: 'Zamykam rekrutację' }, los = n => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };
  const konfetti = q => { if (q < 0 || spokojnie) return; for (let i = 0; i < 130; i++) { const v = .55 + los(i) * .6, y = -40 - los(i + 7) * H * .7 + q * H * .42 * v, x = (los(i + 3) + .04 * Math.sin(q * 2.2 + i)) * W, a = q * (2 + los(i + 5) * 5) + i; if (y > H + 20) continue; g.save(); g.translate(x, y); g.rotate(a * .6); g.scale(1, Math.cos(a)); g.fillStyle = KOL[i % KOL.length]; g.fillRect(-5, -8, 10, 16); g.restore(); } };
  const klatka = s => { g.setTransform(c.width / W, 0, 0, c.height / H, 0, 0); rysuj(g, W, H, Math.min(s, STOP), imieHr, null, napisy); konfetti(s - FINAL); };
  const rozmiar = () => { W = innerWidth; H = innerHeight; const q = Math.min(2, devicePixelRatio || 1); c.width = W * q; c.height = H * q; klatka(t); };
  const zakoncz = () => { if (gotowe) return; gotowe = true; okno.classList.add('po'); koniec?.(); };
  const petla = teraz => { if (!zyje) return; start ??= teraz; t = (teraz - start) / 1000; klatka(t); if (t > FINAL + .9) zakoncz(); if (t < FINAL + 7) requestAnimationFrame(petla); };
  const stop = () => { zyje = false; dzwiek?.pause(); removeEventListener('resize', rozmiar); c.width = c.height = 0; };
  okno.classList.remove('po'); okno.showModal(); addEventListener('resize', rozmiar); okno.addEventListener('close', stop, { once: true });
  if (spokojnie) { t = STOP; rozmiar(); zakoncz(); } else { rozmiar(); if (dzwiek) { try { dzwiek.currentTime = 0; dzwiek.volume = 1; dzwiek.play().catch(() => {}); } catch { /* bez dźwięku */ } } requestAnimationFrame(petla); }
  return { pomin: () => { if (gotowe) return; start = performance.now() - (FINAL + 1) * 1000; dzwiek?.pause(); } };
}
