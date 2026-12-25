// Kontrola oferty: czego w ogłoszeniu brakuje i co może brzmieć dyskryminująco. Podpowiedzi, nie porada prawna.
// Stawka, neutralne nazwy stanowisk i zakaz pytania o wcześniejsze zarobki: art. 18(3ca) i 22(1) Kodeksu pracy, zmiany obowiązują od 24.12.2025.
import { rozloz, CHRONIONE } from './dopasuj.js?v=18';
import { fold } from '../zamazywarka/dane.js?v=18';
const OBIE = /\((?:[kmfdx]\s*\/\s*)+[kmfdx]\)|\p{L}{4,}\s*\/\s*-?(?:ka|a|\p{L}{4,})(?!\p{L})/iu;
const MESKIE = /(?<!\p{L})(?:specjalista|ksiegowy|kierownik|asystent|doradca|kierowca|magazynier|sprzedawca|handlowiec|mechanik|analityk|programista|technik|operator|pracownik|koordynator|konsultant|informatyk|referent|przedstawiciel|nauczyciel|inzynier|recepcjonista|kucharz|kelner|dyrektor|administrator|menedzer|elektryk|spawacz|opiekun|rekruter|prawnik|grafik|kasjer)(?!\p{L})/u;
const ZENSKIE = /(?<!\p{L})(?:specjalistka|ksiegowa|kierowniczka|asystentka|doradczyni|sprzedawczyni|programistka|recepcjonistka|kucharka|kelnerka|sekretarka|opiekunka|kasjerka|nauczycielka|sprzataczka|pracownica|koordynatorka|konsultantka|rekruterka|hostessa)(?!\p{L})/u;
const ROWNOSC = /bez wzgledu|niezaleznie od|rown\w* szans|roznorodn|zachecamy|orzeczeni|dostosowan/;
const SFORMULOWANIA = [
  [/mlod\w*(?:,? (?:i )?(?:dynamiczn|zgran|ambitn|kreatywn)\w*)? (?:zespol|team|kadr)/, 'Młody zespół', 'Może zniechęcać starsze osoby i sugerować preferencję wieku. Opisz raczej, jak zespół pracuje.'],
  [/native speaker|jezyk\w* ojczyst/, 'Native speaker', 'Może wykluczać ze względu na pochodzenie. Podaj poziom, np. C2.'],
  [/dyspozycyjn/, 'Dyspozycyjność', 'Napisz konkretnie: jakie godziny, zmiany albo wyjazdy.'],
  [/(?:cv|zgloszeni\w*|aplikacj\w*) (?:ze zdjeciem|z fotografia)|zdjeci\w* (?:w|do) cv/, 'Zdjęcie w CV', 'Zdjęcie nie jest potrzebne do oceny kwalifikacji i może prowadzić do dyskryminacji.'],
  [/niekaraln|niekaran/, 'Niekaralność', 'O takie zaświadczenie można prosić tylko wtedy, gdy pozwala na to przepis dotyczący tej pracy.'],
  [/(?:dotychczasow|poprzedni|obecn|aktualn)\w* (?:wynagrodz|zarobk|pensj)/, 'Pytanie o zarobki', 'Kodeks pracy zakazuje pytania o wynagrodzenie w obecnej i poprzednich pracach.']
];
const kr = (t, n = 110) => t.length > n ? t.slice(0, n - 2).replace(/\s\S*$/, '') + '…' : t;

/** -> [{ waga: 'wazne' | 'uwaga', tytul, opis, cytat }] */
export function sprawdzOferte({ tekst, oferta, wym }) {
  if (!oferta || tekst.trim().length < 60) return [];
  const out = [], pola = Object.fromEntries(oferta.pola), linie = tekst.split('\n').map(l => l.replace(/^[#\-•*\s]+/, '').trim()).filter(Boolean), dodaj = (waga, tytul, opis, cytat = '') => out.push({ waga, tytul, opis, cytat: cytat && kr(cytat) });
  if (!pola.Stawka) dodaj('wazne', 'Brak stawki', 'Kandydat musi poznać wynagrodzenie najpóźniej przed podpisaniem umowy, a najlepiej już z ogłoszenia. Podaj kwotę albo widełki.');
  else if (/^do\b/i.test(pola.Stawka) || /^od\b(?!.*(?:\bdo\b|[-–]))/i.test(pola.Stawka)) dodaj('uwaga', 'Niepełne widełki', 'Podaj dolną i górną granicę, nie tylko jedną z nich.', pola.Stawka);
  const st = fold(oferta.stanowisko || ''); if (st && !OBIE.test(oferta.stanowisko) && (MESKIE.test(st) !== ZENSKIE.test(st))) dodaj('wazne', 'Nazwa stanowiska w jednej formie', 'Nazwa ma być neutralna płciowo. Dodaj obie formy albo nazwę opisową, np. „osoba do obsługi klienta”.', oferta.stanowisko);
  for (const l of linie) { const f = fold(l); if (CHRONIONE.test(f) && !ROWNOSC.test(f)) dodaj('wazne', 'Może brzmieć dyskryminująco', 'Wiek, płeć, stan cywilny, zdrowie czy pochodzenie nie mogą być wymaganiem. Usuń to albo zastąp konkretną umiejętnością.', l); }
  for (const [re, t, o] of SFORMULOWANIA) { const l = linie.find(l => re.test(fold(l))); if (l) dodaj('uwaga', t, o, l); }
  const brak = [['Miejsce', 'miejsca pracy'], ['Tryb', 'trybu pracy (stacjonarnie, hybrydowo, zdalnie)'], ['Umowa', 'rodzaju umowy']].filter(([k]) => !pola[k]).map(([, t]) => t); if (!oferta.zadaniaPelne?.length) brak.push('listy obowiązków'); if (!oferta.ofertaPelna?.length) brak.push('informacji, co firma daje w zamian');
  if (brak.length) dodaj('uwaga', 'Brakuje podstawowych informacji', `Nie widzę: ${brak.join(', ')}.`);
  const akt = wym.filter(w => w.rodzaj !== 'pomin' && w.tekst.trim()), musi = akt.filter(w => w.rodzaj === 'musi' && !rozloz(w.tekst).miekkie), roz = akt.map(w => ({ w, r: rozloz(w.tekst) }));
  if (musi.length > 7) dodaj('uwaga', `Długa lista must have (${musi.length})`, 'Im dłuższa lista, tym więcej dobrych osób się nie zgłosi. Przenieś część do nice to have.');
  if (akt.length > 2 && !akt.some(w => w.rodzaj === 'mile')) dodaj('uwaga', 'Wszystko jest must have', 'Zaznacz, co można doszkolić po zatrudnieniu. Scoring też będzie wtedy dokładniejszy.');
  const bezPoziomu = roz.find(({ r }) => r.el.some(e => e.typ === 'jezyk' && !e.poziom)); if (bezPoziomu) dodaj('uwaga', 'Język bez poziomu', 'Dopisz poziom, np. B2. Bez tego każdy rozumie to inaczej.', bezPoziomu.w.tekst);
  const bezLat = !roz.some(({ r }) => r.el.some(e => e.typ === 'lata')) && roz.find(({ w, r }) => /doswiadcz/.test(fold(w.tekst)) && !r.miekkie && !r.el.some(e => e.typ === 'lata')); if (bezLat) dodaj('uwaga', 'Doświadczenie bez liczby lat', 'Dopisz, ile lat albo jakie konkretne zadania trzeba mieć za sobą.', bezLat.w.tekst);
  return out.sort((a, b) => (a.waga !== 'wazne') - (b.waga !== 'wazne'));
}
