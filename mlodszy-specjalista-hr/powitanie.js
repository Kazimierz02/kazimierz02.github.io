// Powitanie z animacją i głosem. Imię bierzemy z końcówki linku (#Natalia): ta część adresu nie jest wysyłana na serwer i nie ma jej w kodzie strony.
(() => {
  const $ = id => document.getElementById(id), box = $('powitanie'), strona = document.querySelector('.strona'), KLUCZ = 'imie-powitania';
  const poprawne = t => { try { t = decodeURIComponent(t).normalize('NFC').trim(); } catch { return ''; } return /^\p{L}[\p{L}\- ]{1,19}$/u.test(t) ? t[0].toUpperCase() + t.slice(1) : ''; };
  let imie = poprawne(location.hash.slice(1));
  // zapamiętane tylko w tej przeglądarce, żeby powitanie działało też po wejściu bez imienia w linku
  try { if (imie) localStorage.setItem(KLUCZ, imie); else imie = poprawne(localStorage.getItem(KLUCZ) || ''); } catch { /* tryb prywatny */ }
  if (imie) $('pow-imie').textContent = imie + '!'; else { $('pow-czesc').textContent = 'Cześć!'; $('pow-imie').hidden = true; }
  strona.inert = true; document.documentElement.classList.add('wita');

  const mowa = window.speechSynthesis; mowa?.getVoices();   // pierwsze wywołanie tylko uruchamia ładowanie głosów
  function powiedz() {
    if (!mowa || !window.SpeechSynthesisUtterance) return;
    // tylko głos zainstalowany na urządzeniu: niektóre przeglądarki mają też głosy, które wysyłają tekst do internetu
    const glosy = mowa.getVoices(), pl = glosy.filter(g => /^pl/i.test(g.lang) && g.localService); if (glosy.length && !pl.length) return;
    const w = new SpeechSynthesisUtterance(`Cześć${imie ? ', ' + imie : ''}! Witamy w porównywarce kandydatów. Wklej tutaj link do oferty i wrzuć CV.`);
    w.lang = 'pl-PL'; if (pl.length) w.voice = pl.find(g => /zosia|ewa|paulina|zofia/i.test(g.name)) || pl[0]; w.rate = 1.03; w.pitch = 1.08; mowa.cancel(); mowa.speak(w);
  }
  function dzwonek() {                                      // trzy ciepłe dźwięki w górę, bez pliku audio
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const a = new A(), t0 = a.currentTime + .03; a.resume?.();
    [523.25, 659.25, 783.99].forEach((f, i) => [[1, .16], [2, .05]].forEach(([k, sila]) => {
      const o = a.createOscillator(), g = a.createGain(), t = t0 + i * .13; o.type = 'sine'; o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(sila, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .9); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 1);
    }));
    setTimeout(() => a.close().catch(() => {}), 1800);
  }
  let koniec = false;
  function wejdz(glos) {
    if (koniec) return; koniec = true;
    if (glos) { try { dzwonek(); } catch { /* bez dźwięku też działa */ } try { powiedz(); } catch { /* jw. */ } }
    strona.inert = false; document.documentElement.classList.remove('wita'); box.classList.add('znika');
    const link = $('link'); link.classList.add('wskaz'); link.addEventListener('input', () => link.classList.remove('wskaz'), { once: true }); setTimeout(() => link.classList.remove('wskaz'), 9000);
    setTimeout(() => { box.remove(); if (matchMedia('(pointer: fine)').matches) link.focus({ preventScroll: true }); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700);
  }
  $('pow-start').addEventListener('click', () => wejdz(true)); $('pow-cicho').addEventListener('click', () => wejdz(false));
  box.addEventListener('keydown', e => { if (e.key === 'Escape') wejdz(false); }); box.focus({ preventScroll: true });
  addEventListener('pagehide', () => mowa?.cancel());
})();
