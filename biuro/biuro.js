// Wejście do biura z oficjalnym odtwarzaczem YouTube na dużym ekranie. Światła idą za czasem piosenki, który podaje sam odtwarzacz.
(() => {
  const FILM = 'BN1WwnEDWAM', YT = 'https://www.youtube-nocookie.com', KLUCZ = 'imie-powitania', $ = id => document.getElementById(id);
  // chwile w piosence (sekundy): pierwsze uderzenia gitary, wejście perkusji i stały puls po nim
  const LAMPY = [.88, 3.41, 5.25, 7.27], EKRANY = [3.41, 5.25, 7.27], PERKUSJA = 9.57, UDERZENIE = .5326, FAZA = 10.47;
  const poprawne = t => { try { t = decodeURIComponent(t).normalize('NFC').trim(); } catch { return ''; } return /^\p{L}[\p{L}\- ]{1,19}$/u.test(t) ? t[0].toUpperCase() + t.slice(1) : ''; };
  let imie = poprawne(location.hash.slice(1)); try { if (imie) localStorage.setItem(KLUCZ, imie); else imie = poprawne(localStorage.getItem(KLUCZ) || ''); } catch { /* tryb prywatny */ }
  $('tytul').textContent = imie ? `Biuro: ${imie}` : 'Biuro HR'; $('czesc').append('Cześć' + (imie ? ', ' : '')); const zn = document.createElement('span'); zn.textContent = imie + '!'; $('czesc').append(imie ? zn : '!');
  if (imie) document.querySelectorAll('.do-hr').forEach(a => { a.href += '#' + encodeURIComponent(imie); });

  const plotno = $('plotno'), g = plotno.getContext('2d'), spokojnie = matchMedia('(prefers-reduced-motion: reduce)').matches, film = { s: -1, puls: 0, lampy: LAMPY, ekrany: EKRANY, wejscie: PERKUSJA };
  let W = 0, H = 0, start = null, ramka = null, naEkranie = false, przywitane = false;
  let awaria = false, gra = false, czas = 0, kiedy = 0, slyszy = false;      // ostatni czas piosenki z odtwarzacza i moment, w którym go podał
  const DROGA = 4.9;
  const czasPiosenki = teraz => gra ? czas + (teraz - kiedy) / 1000 : czas;
  function klatka(teraz) {
    const t = start === null ? 0 : spokojnie ? DROGA : Math.min(DROGA, (teraz - start) / 1000), p = czasPiosenki(teraz);
    if (p > 0) film.s = Math.max(film.s, 0); film.s = p > 0 ? p : film.s; film.puls = gra && p > PERKUSJA && !spokojnie ? 1 - (((p - FAZA) / UDERZENIE) % 1 + 1) % 1 : 0;
    g.setTransform(plotno.width / W, 0, 0, plotno.height / H, 0, 0); wejscie.rysuj(g, W, H, t, imie, film); return t;
  }
  function petla(teraz) {
    const t = klatka(teraz);
    if (!naEkranie && t >= DROGA) { naEkranie = true; ustawFilm(); $('film').classList.add('widac'); $('srodek').hidden = false; polec('playVideo'); }
    if (!przywitane && film.s >= PERKUSJA) { przywitane = true; $('wskazowka').hidden = true; $('czesc').hidden = $('gotowe').hidden = false; }
    requestAnimationFrame(petla);
  }
  // odtwarzacz dokładnie na narysowanym ekranie; YouTube wymaga co najmniej 200 na 200 px
  function ustawFilm() { const e = film.ekran; if (!e) return; const h = Math.max(200, e.h), w = Math.min(W, Math.max(e.w, h * 16 / 9)), y = Math.max(0, e.y + e.h / 2 - h / 2); Object.assign($('film').style, { left: (W - w) / 2 + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); }
  function rozmiar() { W = innerWidth; H = innerHeight; const q = Math.min(2, devicePixelRatio || 1); plotno.width = W * q; plotno.height = H * q; klatka(performance.now()); if (naEkranie) ustawFilm(); }

  // rozmowa z odtwarzaczem przez postMessage, bez dokładania skryptów YouTube do strony
  const wyslij = d => ramka?.contentWindow?.postMessage(JSON.stringify(d), YT), polec = f => wyslij({ event: 'command', func: f, args: [] });
  addEventListener('message', e => {
    if (e.origin !== YT || e.source !== ramka?.contentWindow) return; let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
    slyszy = true; if (awaria) return; const teraz = performance.now(), i = d?.info;
    if (d?.event === 'onError') { awaria = true; $('wskazowka').textContent = 'Muzyka się nie wczytała. Uruchamiam biuro bez niej…'; setTimeout(() => { gra = true; czas = 0; kiedy = performance.now(); }, Math.max(0, start + DROGA * 1000 + 600 - performance.now())); return; }
    const stan = d?.event === 'onStateChange' ? i : i?.playerState; if (typeof stan === 'number') { if (gra && stan !== 1) czas = czasPiosenki(teraz); gra = stan === 1; kiedy = teraz; }
    if (typeof i?.currentTime === 'number') { czas = i.currentTime; kiedy = teraz; }
    if (gra && !przywitane) $('wskazowka').textContent = 'Uruchamiam biuro…';
  });
  // gdyby odtwarzacz nic nie mówił, stuknięcie w niego też włącza światła
  addEventListener('blur', () => setTimeout(() => { if (naEkranie && !slyszy && document.activeElement === ramka) { gra = true; czas = 0; kiedy = performance.now(); } }, 700));

  function wejdz() {
    if (start !== null) return; start = performance.now(); $('drzwi').hidden = true;
    ramka = document.createElement('iframe'); ramka.title = 'The Clash: Should I Stay or Should I Go (YouTube)'; ramka.allow = 'autoplay; encrypted-media; picture-in-picture'; ramka.referrerPolicy = 'strict-origin-when-cross-origin';
    ramka.src = `${YT}/embed/${FILM}?enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}`;
    const sluchaj = setInterval(() => { slyszy ? clearInterval(sluchaj) : wyslij({ event: 'listening', id: 'biuro', channel: 'widget' }); }, 300); setTimeout(() => clearInterval(sluchaj), 60000);
    $('film').append(ramka); requestAnimationFrame(petla);
  }
  $('start').addEventListener('click', wejdz); plotno.addEventListener('click', wejdz); rozmiar(); addEventListener('resize', rozmiar);
  document.fonts?.load('700 40px Nagl', 'Cześć, Natalia').then(() => document.fonts.load('600 16px Tekst', 'Specjalistka')).then(() => start === null && rozmiar()).catch(() => {});
})();
