// Gotowe wiadomości do kandydatów. Same szablony wypełnione danymi z oceny, nic nie jest wysyłane ze strony.
const lista = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' i ' + l.at(-1) : l[0] || '';
export const RODZAJE = [['zaproszenie', 'Zaproszenie'], ['dopytanie', 'Prośba o uzupełnienie'], ['odmowa', 'Odmowa']];
export const domyslna = (typ, status) => status === 'odpada' ? 'odmowa' : status === 'wybrana' ? 'zaproszenie' : typ === 'tak' ? 'zaproszenie' : typ === 'czesc' ? 'dopytanie' : 'odmowa';
const PYT = { jezyk: x => `jaki jest poziom języka: ${x.pelna.split(' ')[0]}`, edukacja: x => x.v ? 'kiedy planowane jest ukończenie studiów' : 'jakie są ukończone szkoły, kursy lub certyfikaty z tej dziedziny', prawko: x => `czy jest ${x.pelna.replace(/ (\w)$/, ' kat. $1')}`, lata: () => 'ile trwa łączne doświadczenie na podobnym stanowisku', branza: x => `czy była praca w branży: ${x.pelna.replace('branża: ', '')}`, slownik: x => `czy jest doświadczenie z: ${x.nazwa}` };

/** u: uzasadnij(), oferta: { stanowisko, pola } -> { temat, tresc } */
export function wiadomosc(rodzaj, { u, atuty = [], oferta = {} }) {
  const firma = (oferta.pola || []).find(([k]) => k === 'Firma')?.[1], stan = (oferta.stanowisko || '').replace(/\s*\((?:[kmfdx]\s*\/\s*)+[kmfdx]\)/i, ''), rola = stan ? `na stanowisko ${stan}${firma ? ` w firmie ${firma}` : ''}` : 'w naszej rekrutacji', podpis = '\n\nPozdrawiam\n[imię i nazwisko]';
  const T = { zaproszenie: `Zaproszenie na rozmowę${stan ? ': ' + stan : ''}`, dopytanie: `Krótkie pytanie o CV${stan ? ': ' + stan : ''}`, odmowa: `Rekrutacja${stan ? ': ' + stan : ''}` };
  if (rodzaj === 'zaproszenie') return { temat: T.zaproszenie, tresc: `Dzień dobry,\n\ndziękuję za zgłoszenie ${rola}.${atuty.length ? ` W CV zwróciły moją uwagę: ${lista(atuty.slice(0, 3))}.` : ''} Chętnie porozmawiam o szczegółach i odpowiem na pytania o tę pracę.\n\nProponuję rozmowę telefoniczną, około 20 minut. Pasuje mi:\n- [termin 1]\n- [termin 2]\n- [termin 3]\n\nProszę o odpowiedź, który termin jest wygodny, albo o propozycję innego.${podpis}` };
  if (rodzaj === 'dopytanie') {
    const p = [...new Set(u.straty.flatMap(({ o }) => o.skladowe.filter(x => x.v < 1 && !(o.albo && x.typ === 'slownik' && o.skladowe.some(y => y.v === 1))).map(x => PYT[x.typ] ? PYT[x.typ](x) : `jak wygląda doświadczenie w tym zakresie: ${o.w.tekst}`)))].slice(0, 5);
    return { temat: T.dopytanie, tresc: `Dzień dobry,\n\ndziękuję za zgłoszenie ${rola}. Część wymagań widzę w CV, a o resztę chcę dopytać, żeby niczego nie pominąć.\n\n${p.length ? 'Proszę o krótką informację:\n' + p.map(t => `- ${t}`).join('\n') : 'Proszę o informację, od kiedy możliwe jest rozpoczęcie pracy i jakie są oczekiwania finansowe.'}\n\nWystarczy kilka zdań w odpowiedzi. Potem dam znać, co dalej.${podpis}` };
  }
  return { temat: T.odmowa, tresc: `Dzień dobry,\n\ndziękuję za zgłoszenie ${rola} i za czas poświęcony na przygotowanie CV.\n\nTym razem do rozmów zapraszam osoby, których doświadczenie jest bliższe wymaganiom tej oferty. Wiem, że to nie jest odpowiedź, na którą się czeka. Dotyczy ona tylko tej jednej rekrutacji i kolejne zgłoszenia są mile widziane.\n\nŻyczę powodzenia w dalszych poszukiwaniach.${podpis}` };
}
