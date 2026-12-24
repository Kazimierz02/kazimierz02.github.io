// Powitanie: drzwi biura, animacja (wejscie.js) i muzyka. Bez głosu z syntezatora, bo brzmiał odstraszająco. Imię bierzemy z końcówki linku (#Natalia):
// ta część adresu nie jest wysyłana na serwer i nie ma jej w kodzie strony.
(() => {
  const $ = id => document.getElementById(id), box = $('powitanie'), plotno = $('pow-plotno'), strona = document.querySelector('.strona'), KLUCZ = 'imie-powitania', { rysuj, KONIEC } = globalThis.wejscie;
  const poprawne = t => { try { t = decodeURIComponent(t).normalize('NFC').trim(); } catch { return ''; } return /^\p{L}[\p{L}\- ]{1,19}$/u.test(t) ? t[0].toUpperCase() + t.slice(1) : ''; };
  let imie = poprawne(location.hash.slice(1));
  // zapamiętane tylko w tej przeglądarce, żeby powitanie działało też po wejściu bez imienia w linku
  try { if (imie) localStorage.setItem(KLUCZ, imie); else imie = poprawne(localStorage.getItem(KLUCZ) || ''); } catch { /* tryb prywatny */ }
  $('pow-tyt').textContent = imie ? `Cześć, ${imie}!` : 'Cześć!';
  // kto przyszedł ze strony wejściowej ../biuro/, ma powitanie za sobą
  if (/[?&]z=biuro\b/.test(location.search)) { box.hidden = true; return; }
  strona.inert = true; document.documentElement.classList.add('wita');

  const g = plotno.getContext('2d'); let W = 0, H = 0, start = null, stan = 'drzwi', muzyka = null;
  const klatka = t => { g.setTransform(plotno.width / W, 0, 0, plotno.height / H, 0, 0); rysuj(g, W, H, t, imie); };
  function rozmiar() { W = innerWidth; H = innerHeight; const q = Math.min(2, devicePixelRatio || 1); plotno.width = W * q; plotno.height = H * q; if (stan === 'drzwi') klatka(0); }
  rozmiar(); addEventListener('resize', rozmiar);
  document.fonts?.load('700 40px Nagl', 'Cześć, Natalia').then(() => document.fonts.load('600 16px Tekst', 'Specjalistka')).then(() => stan === 'drzwi' && klatka(0)).catch(() => {});

  function wejdz(dzwiek) {
    if (stan !== 'drzwi') return; stan = 'gra'; box.classList.add('gra'); $('pow-pomin').focus({ preventScroll: true });
    const rusz = () => { if (start === null && stan === 'gra') { start = performance.now(); requestAnimationFrame(petla); } };
    if (dzwiek) {
      try { muzyka = $('pow-muzyka'); muzyka.currentTime = 0; muzyka.play().then(rusz, rusz); } catch { rusz(); }
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return zakoncz(false);
    setTimeout(rusz, dzwiek ? 450 : 0);
  }
  function petla(teraz) {
    if (stan !== 'gra') return; const t = Math.max(0, (teraz - start) / 1000);
    klatka(t); t >= KONIEC ? zakoncz(false) : requestAnimationFrame(petla);
  }
  function zakoncz(pominiete) {
    if (stan === 'koniec') return; stan = 'koniec';
    if (pominiete) { if (muzyka) { const m = muzyka, z = setInterval(() => { try { m.volume = Math.max(0, m.volume - .12); } catch { m.volume = 0; } if (m.volume <= 0 || iosGlosnosc(m)) { m.pause(); clearInterval(z); } }, 30); } }
    strona.inert = false; document.documentElement.classList.remove('wita'); box.classList.add('znika'); removeEventListener('resize', rozmiar);
    const link = $('link'); link.classList.add('wskaz'); link.addEventListener('input', () => link.classList.remove('wskaz'), { once: true }); setTimeout(() => link.classList.remove('wskaz'), 9000);
    setTimeout(() => { box.hidden = true; plotno.width = plotno.height = 0; if (matchMedia('(pointer: fine)').matches) link.focus({ preventScroll: true }); }, 450);
  }
  const iosGlosnosc = m => m.volume === 1;                  // iPhone nie pozwala zmieniać głośności ze strony, wtedy po prostu wyłączamy
  $('pow-start').addEventListener('click', () => wejdz(true)); $('pow-cicho').addEventListener('click', () => wejdz(false)); $('pow-pomin').addEventListener('click', () => zakoncz(true));
  plotno.addEventListener('click', () => { if (stan === 'drzwi') wejdz(true); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && stan !== 'koniec') zakoncz(true); }); box.focus({ preventScroll: true });
  addEventListener('pagehide', () => muzyka?.pause());
})();
