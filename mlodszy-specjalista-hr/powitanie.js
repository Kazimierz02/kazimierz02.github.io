// Powitanie: drzwi biura, animacja (wejscie.js), muzyka i głos. Imię bierzemy z końcówki linku (#Natalia):
// ta część adresu nie jest wysyłana na serwer i nie ma jej w kodzie strony.
(() => {
  const $ = id => document.getElementById(id), box = $('powitanie'), plotno = $('pow-plotno'), strona = document.querySelector('.strona'), KLUCZ = 'imie-powitania', { rysuj, FINAL, KONIEC } = globalThis.wejscie;
  const poprawne = t => { try { t = decodeURIComponent(t).normalize('NFC').trim(); } catch { return ''; } return /^\p{L}[\p{L}\- ]{1,19}$/u.test(t) ? t[0].toUpperCase() + t.slice(1) : ''; };
  let imie = poprawne(location.hash.slice(1));
  // zapamiętane tylko w tej przeglądarce, żeby powitanie działało też po wejściu bez imienia w linku
  try { if (imie) localStorage.setItem(KLUCZ, imie); else imie = poprawne(localStorage.getItem(KLUCZ) || ''); } catch { /* tryb prywatny */ }
  $('pow-tyt').textContent = imie ? `Cześć, ${imie}!` : 'Cześć!';
  strona.inert = true; document.documentElement.classList.add('wita');

  const g = plotno.getContext('2d'); let W = 0, H = 0, start = null, stan = 'drzwi', muzyka = null, zGlosem = false, powiedziane = false;
  const klatka = t => { g.setTransform(plotno.width / W, 0, 0, plotno.height / H, 0, 0); rysuj(g, W, H, t, imie); };
  function rozmiar() { W = innerWidth; H = innerHeight; const q = Math.min(2, devicePixelRatio || 1); plotno.width = W * q; plotno.height = H * q; if (stan === 'drzwi') klatka(0); }
  rozmiar(); addEventListener('resize', rozmiar);
  document.fonts?.load('700 40px Nagl', 'Cześć, Natalia').then(() => document.fonts.load('600 16px Tekst', 'Specjalistka')).then(() => stan === 'drzwi' && klatka(0)).catch(() => {});

  const mowa = window.speechSynthesis; mowa?.getVoices();   // pierwsze wywołanie tylko uruchamia ładowanie głosów
  function powiedz(tekst, glosnosc = 1) {
    if (!mowa || !window.SpeechSynthesisUtterance) return;
    // tylko głos zainstalowany na urządzeniu: niektóre przeglądarki mają też głosy, które wysyłają tekst do internetu
    const glosy = mowa.getVoices(), pl = glosy.filter(v => /^pl/i.test(v.lang) && v.localService); if (glosy.length && !pl.length) return;
    const w = new SpeechSynthesisUtterance(tekst); w.lang = 'pl-PL'; if (pl.length) w.voice = pl.find(v => /zosia|ewa|paulina|zofia/i.test(v.name)) || pl[0]; w.volume = glosnosc; w.pitch = 1.05; mowa.speak(w);
  }
  function wejdz(dzwiek) {
    if (stan !== 'drzwi') return; stan = 'gra'; zGlosem = dzwiek; box.classList.add('gra'); $('pow-pomin').focus({ preventScroll: true });
    const rusz = () => { if (start === null && stan === 'gra') { start = performance.now(); requestAnimationFrame(petla); } };
    if (dzwiek) {
      try { mowa?.cancel(); powiedz('.', 0); } catch { /* bez głosu */ }  // iPhone pozwala mówić później tylko, gdy głos ruszył przy stuknięciu
      try { muzyka = $('pow-muzyka'); muzyka.currentTime = 0; muzyka.play().then(rusz, rusz); } catch { rusz(); }
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { mow(); return zakoncz(false); }
    setTimeout(rusz, dzwiek ? 450 : 0);
  }
  function mow() { if (zGlosem && !powiedziane) { powiedziane = true; try { powiedz(`Cześć${imie ? ', ' + imie : ''}! Witamy w porównywarce. Wszystko gotowe do pracy. Wklej link do oferty i wrzuć CV.`); } catch { /* bez głosu */ } } }
  function petla(teraz) {
    if (stan !== 'gra') return; const t = Math.max(0, (teraz - start) / 1000);
    klatka(t); if (t >= FINAL + .55) mow(); t >= KONIEC ? zakoncz(false) : requestAnimationFrame(petla);
  }
  function zakoncz(pominiete) {
    if (stan === 'koniec') return; stan = 'koniec';
    if (pominiete) { mowa?.cancel(); if (muzyka) { const m = muzyka, z = setInterval(() => { try { m.volume = Math.max(0, m.volume - .12); } catch { m.volume = 0; } if (m.volume <= 0 || iosGlosnosc(m)) { m.pause(); clearInterval(z); } }, 30); } }
    strona.inert = false; document.documentElement.classList.remove('wita'); box.classList.add('znika'); removeEventListener('resize', rozmiar);
    const link = $('link'); link.classList.add('wskaz'); link.addEventListener('input', () => link.classList.remove('wskaz'), { once: true }); setTimeout(() => link.classList.remove('wskaz'), 9000);
    setTimeout(() => { box.hidden = true; plotno.width = plotno.height = 0; if (matchMedia('(pointer: fine)').matches) link.focus({ preventScroll: true }); }, 450);
  }
  const iosGlosnosc = m => m.volume === 1;                  // iPhone nie pozwala zmieniać głośności ze strony, wtedy po prostu wyłączamy
  $('pow-start').addEventListener('click', () => wejdz(true)); $('pow-cicho').addEventListener('click', () => wejdz(false)); $('pow-pomin').addEventListener('click', () => zakoncz(true));
  plotno.addEventListener('click', () => { if (stan === 'drzwi') wejdz(true); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && stan !== 'koniec') zakoncz(true); }); box.focus({ preventScroll: true });
  addEventListener('pagehide', () => { mowa?.cancel(); muzyka?.pause(); });
})();
