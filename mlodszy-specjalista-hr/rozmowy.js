// Rozmowy z kandydatami: status, ocena, notatka i termin do kalendarza.
import { el } from './dom.js?v=18';
export const STATUSY = [['', 'Bez statusu'], ['dzwonic', 'Do telefonu'], ['cisza', 'Brak odpowiedzi'], ['umowiona', 'Rozmowa umówiona'], ['po', 'Po rozmowie'], ['odpada', 'Odpada'], ['wybrana', 'Wybrana osoba']];
export const statusTekst = s => s ? STATUSY.find(([k]) => k === s)?.[1] || '' : '';
export const pustaRozmowa = () => ({ status: '', ocena: 0, notatka: '', termin: '', min: 20 });
export const terminTekst = t => t ? new Date(t).toLocaleString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
const dwa = n => String(n).padStart(2, '0'), lokalnie = d => `${d.getFullYear()}-${dwa(d.getMonth() + 1)}-${dwa(d.getDate())}T${dwa(d.getHours())}:${dwa(d.getMinutes())}`;
/** Propozycja: najbliższy dzień roboczy o 10:00. */
export function propozycja(teraz = new Date()) { const d = new Date(teraz); do d.setDate(d.getDate() + 1); while (d.getDay() % 6 === 0); d.setHours(10, 0, 0, 0); return lokalnie(d); }

const utc = d => d.toISOString().replace(/[-:]|\.\d{3}/g, ''), ucieczka = t => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** Wiersz pliku .ics ma najwyżej 75 bajtów, dalszy ciąg zaczyna się od spacji. */
const zlam = w => { const enc = new TextEncoder(); let out = '', ile = 0; for (const z of w) { const b = enc.encode(z).length; if (ile + b > 73) { out += '\r\n '; ile = 1; } out += z; ile += b; } return out; };
export function ics({ start, min = 20, tytul, opis = '', teraz = new Date(), uid }) {
  const a = new Date(start), b = new Date(+a + min * 60000);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mlodszy specjalista HR//PL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${uid || crypto.randomUUID()}@rozmowa`, `DTSTAMP:${utc(teraz)}`, `DTSTART:${utc(a)}`, `DTEND:${utc(b)}`, `SUMMARY:${ucieczka(tytul)}`, `DESCRIPTION:${ucieczka(opis)}`, 'CLASS:PRIVATE',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT10M', `DESCRIPTION:${ucieczka(tytul)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(zlam).join('\r\n') + '\r\n';
}

/** Karty rozmów. zmiana(k, co) po każdej zmianie, kalendarz(k) po umówieniu terminu. */
export function rysujRozmowy(wyn, { otwarte = new Set(), zmiana, kalendarz, pytania }) {
  return wyn.map(r => {
    const k = r.k, m = k.rozmowa ??= pustaRozmowa(), ko = k.kontakt || {}, znak = el('span', { className: 'status', textContent: statusTekst(m.status) }), id = 'roz' + k.nr; znak.dataset.s = m.status;
    const status = el('select', { id: id + 's' }, STATUSY.map(([v, t]) => el('option', { value: v, textContent: t, selected: v === m.status })));
    status.addEventListener('change', () => { m.status = status.value; zmiana(k, 'status'); });
    const oceny = el('div', { className: 'oceny', role: 'group', 'aria-label': 'Ocena rozmowy od 1 do 5' }, [1, 2, 3, 4, 5].map(n => { const b = el('button', { type: 'button', textContent: n, 'aria-label': `Ocena ${n} z 5` }); b.setAttribute('aria-pressed', m.ocena === n); b.addEventListener('click', () => { m.ocena = m.ocena === n ? 0 : n; [...oceny.children].forEach((x, i) => x.setAttribute('aria-pressed', m.ocena === i + 1)); zmiana(k, 'ocena'); }); return b; }));
    const notatka = el('textarea', { id: id + 'n', value: m.notatka, rows: 4, placeholder: 'Np. zna Enovę, może zacząć od lutego' }); notatka.addEventListener('input', () => { m.notatka = notatka.value; zmiana(k, 'pisze'); }); notatka.addEventListener('change', () => zmiana(k, 'notatka'));
    const kiedy = el('input', { type: 'datetime-local', id: id + 't', value: m.termin || propozycja() }), ile = el('select', { 'aria-label': 'Długość rozmowy' }, [20, 30, 45, 60].map(n => el('option', { value: n, textContent: n + ' min', selected: n === m.min })));
    const dodaj = el('button', { type: 'button', textContent: 'Dodaj do kalendarza' }), info = el('p', { className: 'szary', role: 'status', textContent: m.termin ? `Umówione: ${terminTekst(m.termin)}.` : 'W wydarzeniu będzie imię i telefon, więc trafią do Twojego kalendarza.' });
    dodaj.addEventListener('click', () => { if (!kiedy.value || isNaN(new Date(kiedy.value))) { info.className = 'blad'; info.textContent = 'Wybierz dzień i godzinę.'; return; } m.termin = kiedy.value; m.min = +ile.value; if (['', 'dzwonic', 'cisza'].includes(m.status)) m.status = 'umowiona'; kalendarz(k); zmiana(k, 'termin'); });
    const d = el('details', { open: otwarte.has(k.nr) }, el('summary', {}, el('span', { className: 'kto', textContent: k.nazwa }), znak, el('b', { textContent: r.wynik, 'aria-label': `Score ${r.wynik}` })), el('div', {},
      el('div', { className: 'kontakt' }, ko.imie ? el('strong', { textContent: ko.imie }) : null, ko.telLink ? el('a', { className: 'btn glowny', href: 'tel:' + ko.telLink, textContent: 'Zadzwoń ' + ko.tel }) : el('p', { className: 'blad', textContent: 'W CV nie ma telefonu.' }), ko.mail ? el('a', { href: 'mailto:' + ko.mail, textContent: ko.mail }) : null),
      el('details', { className: 'sciaga' }, el('summary', { textContent: 'O co zapytać' }), el('div', {}, el('ul', { className: 'pytania' }, pytania(r).map(t => el('li', { textContent: t }))))),
      el('div', { className: 'pole' }, el('label', { htmlFor: status.id, textContent: 'Status' }), status),
      el('div', { className: 'pole' }, el('span', { textContent: 'Ocena rozmowy, 5 to najlepsza' }), oceny),
      el('div', { className: 'pole' }, el('label', { htmlFor: notatka.id, textContent: 'Notatka' }), notatka),
      el('div', { className: 'pole' }, el('label', { htmlFor: kiedy.id, textContent: 'Termin rozmowy' }), el('div', { className: 'termin' }, kiedy, ile, dodaj), info)));
    d.dataset.nr = k.nr; return el('li', {}, d);
  });
}
