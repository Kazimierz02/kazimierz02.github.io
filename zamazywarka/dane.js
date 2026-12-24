// Rozpoznawanie danych osobowych w tekście odczytanym ze zdjęcia. Czysta logika, bez DOM.
// Zasada: lepiej zamazać za dużo niż za mało.
export const fold = s => s.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const IMIONA = new Set(`adam adrian agata agnieszka aleksander aleksandra alicja alina amelia andrzej aneta angelika ania anna antoni antonina arkadiusz artur barbara bartlomiej bartosz beata bernadetta blanka blazej bogdan bogumila boguslaw boguslawa bozena bronislaw cecylia cezary czeslaw czeslawa dagmara damian daniel danuta daria dariusz dawid diana dominik dominika dorota edward edyta eliza elzbieta emil emilia ernest eryk eugeniusz ewa ewelina fabian feliks filip franciszek gabriel gabriela genowefa grazyna grzegorz halina hanna helena henryk hubert iga ignacy igor ilona irena ireneusz iwona iza izabela jacek jadwiga jakub jan janina janusz jaroslaw jerzy joanna jolanta jozef jozefa julia julian justyna kacper kaja kajetan kamil kamila karol karolina kasia katarzyna kazimierz kinga klaudia konrad kornelia krystian krystyna krzysztof laura lech lena leon leszek lidia liliana lucja lucyna ludwik lukasz maciej magda magdalena maja maksymilian malgorzata marcel marcelina marcin marek maria marian marianna mariola mariusz marlena marta martyna maryla mateusz michal michalina mieczyslaw mikolaj milena miroslaw miroslawa monika natalia nikodem nikola nina norbert oksana ola olaf olena oliwia oliwier oskar patrycja patryk paulina pawel piotr przemyslaw radoslaw rafal renata robert roksana roman ryszard sandra sebastian slawomir sonia stanislaw stanislawa stefan stefania sylwester sylwia szymon tadeusz teresa tomasz tymon tymoteusz urszula waldemar wanda weronika wieslaw wieslawa wiktor wiktoria witold wladyslaw wladyslawa wlodzimierz wojciech zbigniew zdzislaw zenon zofia zuzanna zygmunt john michael david james mary peter paul oleksandr volodymyr andrii iryna tetiana`.split(/\s+/));

const WZORCE = [
  /[\w.+\-]+\s?[@©®]\s?[\w\-]+(?:\s?\.\s?[\w\-]+)+/g,                             // e-mail
  /(?:https?:\/\/|www\.)\S+|\b(?:linkedin|facebook|instagram|github)\.com\S*/gi,   // profile i adresy www
  /(?<!\d)\d{11}(?!\d)/g,                                                         // PESEL
  /(?<!\d)(?:\+|00)?(?:48)?[\s\-]?\(?\d{3}\)?[\s\-.]?\d{3}[\s\-.]?\d{3}(?!\d)/g,   // telefon
  /(?<!\d)\(?\d{2}\)?[\s\-]\d{3}[\s\-]\d{2}[\s\-]\d{2}(?!\d)/g,                    // telefon stacjonarny
  /(?<!\d)\d{3}-?\d{3}-?\d{2}-?\d{2}(?!\d)|(?<!\d)\d{3}-\d{2}-\d{2}-\d{3}(?!\d)/g, // NIP
  /(?:PL\s?)?\d{2}(?:\s?\d{4}){6}/g,                                              // konto
  /(?<!\d)\d{4}(?:[\s\-]?\d{4}){3}(?!\d)/g,                                       // karta
  /\b[A-Z]{3}\s?\d{6}\b|\b[A-Z]{2}\s?\d{7}\b/g,                                   // dowód, paszport
  /(?<!\d)(?:\d{1,2}[.\-\/]\s?\d{1,2}[.\-\/]\s?(?:19|20)\d{2}|(?:19|20)\d{2}[.\-\/]\d{1,2}[.\-\/]\d{1,2})(?!\d)/g, // daty
  /(?<![\d\-])\d{2}-\d{3}(?![\d\-])(?:\s+\p{Lu}[\p{L}\-]+){0,2}/gu,                // kod pocztowy i miasto
  /(?<!\p{L})(?:ul|al|pl|os)\s?\.\s?\p{L}.*?\d+\s?[a-zA-Z]?(?:\s?[\/m.]+\s?\d+)?/giu, // ulica z numerem
  /\b(?=[A-Z0-9 ]*\d)[A-Z]{2,3}\s?[A-Z0-9]{4,5}\b/g,                               // tablica rejestracyjna
];

// Po takiej etykiecie zamazujemy resztę wiersza, a gdy jest pusta - wartość pod spodem.
const ETYKIETA = /(?<!\p{L})(?:imi[eęa]|imiona|nazwisk\p{L}*|name|surname|(?:data|miejsce)\s+urodz\p{L}*|urodzon\p{L}*|ur\.|date of birth|pesel|adres\p{L}*|address|zamieszka\p{L}*|zam\.|tel\.|telefon\p{L}*|kom\.|phone|e-?mail|(?:nr|numer|seria)\s+(?:i\s+numer\s+)?(?:dowodu|paszportu|konta|rachunku|telefonu)|podpis)(?!\p{L})(?:\s*(?:i|\/|,|oraz)?\s*(?:imi[eę]|imiona|nazwisk\p{L}*|numer|zamieszkania|kom\p{L}*))*\s*[:.;\-]*\s*/giu;

const CYFRY = { O: '0', o: '0', Q: '0', l: '1', I: '1', '|': '1', S: '5', B: '8', Z: '2' };
// OCR myli np. O z 0. Poprawiamy tylko fragmenty złożone głównie z cyfr; długość się nie zmienia.
const popraw = w => (w.match(/\d/g) || []).length * 2 > w.length && !/[@]/.test(w)
  ? w.replace(/[OoQlI|SBZ]/g, c => CYFRY[c]) : w;

// Przymiotniki, które wyglądają jak nazwiska na -ski/-ska, oraz szkoły ("Politechnika Warszawska").
const NIE_NAZWISKA = /^(?:polsk|angielsk|niemieck|francusk|hiszpansk|wlosk|rosyjsk|ukrainsk|czesk|chinsk|japonsk|szwedzk|norwesk|portugalsk|europejsk|zawodowsk|warszawsk|krakowsk|wroclawsk|poznansk|gdansk|slask|lodzk|lubelsk|jagiellonsk|morsk|wojewodzk|miejsk|gminn|lekarsk|informatyczn)/;
const SZKOLA = /uniwersytet|politechnik|akademi|szkol|uczelni|liceum|technikum|instytut/;
// W CV "telefon" i "e-mail" bywają częścią opisu pracy, więc bez dwukropka nie zamazują reszty wiersza.
const LUZNE = /^(?:tel|telefon|kom|phone|e-?mail|name|adres|address|podpis)/;
const CECHY = /(?<!\p{L})(?:stan cywilny|narodowo[sś][cć]|obywatelstwo|wiek|p[lł]e[cć]|wyznanie|nationality|marital status|gender)\s*:\s*/giu;

/** linie: [{words:[{text,x,y,w,h}]}] -> Set słów do zamazania. cv: tryb dla życiorysów (mniej fałszywych trafień, dodatkowo cechy chronione). */
export function znajdzDane(linie, { cv = false } = {}) {
  const trafione = new Set();
  linie.forEach((l, nr) => {
    let oryg = '', norm = ''; const poz = [];
    l.words.forEach((w, i) => {
      if (i) { oryg += ' '; norm += ' '; }
      poz.push([oryg.length, oryg.length + w.text.length]);
      oryg += w.text; norm += popraw(w.text);
    });
    const oznacz = (a, b) => poz.forEach(([s, e], i) => { if (s < b && e > a) trafione.add(l.words[i]); });
    for (const t of new Set([oryg, norm]))
      for (const re of WZORCE) for (const m of t.matchAll(re)) oznacz(m.index, m.index + m[0].length);

    if (cv) for (const m of oryg.matchAll(CECHY)) oznacz(m.index + m[0].length, oryg.length);
    for (const m of oryg.matchAll(ETYKIETA)) {
      if (cv && LUZNE.test(fold(m[0])) && !m[0].includes(':')) continue;
      const koniec = m.index + m[0].length;
      if (/[\p{L}\d]/u.test(oryg.slice(koniec))) { oznacz(koniec, oryg.length); continue; }
      const et = l.words.filter((_, i) => poz[i][1] > m.index);
      const x0 = Math.min(...et.map(w => w.x)), h = Math.max(...et.map(w => w.h)), dol = Math.max(...et.map(w => w.y + w.h));
      const pod = linie.filter((k, j) => j !== nr && k.words.some(w => w.x < x0 + h * 12 && w.x + w.w > x0 - h && w.y > dol - h * .3 && w.y < dol + h * 2))
        .sort((a, b) => a.words[0].y - b.words[0].y)[0];
      pod?.words.filter(w => w.x > x0 - h * 2).forEach(w => trafione.add(w));
    }

    l.words.forEach((w, i) => {
      const goly = w.text.replace(/[^\p{L}\-]/gu, ''), duza = s => /^[^\p{L}]*\p{Lu}/u.test(s || '');
      if (!duza(w.text)) return;
      if (IMIONA.has(fold(goly))) {
        trafione.add(w);
        for (let j = i + 1; j <= i + 2 && duza(l.words[j]?.text); j++) {
          trafione.add(l.words[j]);
          if (!IMIONA.has(fold(l.words[j].text.replace(/[^\p{L}]/gu, '')))) break;
        }
      } else if (/(?:[sc]k[ia]|dzk[ia]|wicz|czyk)$/.test(fold(goly)) && goly.length > 5 && !NIE_NAZWISKA.test(fold(goly)) && !SZKOLA.test(fold(oryg))) trafione.add(w);
    });
  });
  if (cv) nazwiskoZNaglowka(linie, trafione);
  return trafione;
}

// Nazwisko kandydata stoi zwykle samo w jednym z pierwszych wierszy CV. Zamazujemy je wszędzie.
const NIE_NAGLOWEK = /curriculum|vitae|resume|zyciorys|\bcv\b|profil|kontakt|dane|doswiadcz|umiejet|wyksztalc|informaty|specjalist|kierown|manager|menedzer|asystent|technik|inzynier|developer|engineer|analityk|ksiegow|sprzedaw|doradca|konsultant|administrator|magazyn|kierowca|junior|senior|mlodsz|starsz|support|helpdesk|service|desk|summary|podsumowanie|experience|education|skills|about/;
function nazwiskoZNaglowka(linie, trafione) {
  const nazwa = new Set(), czysc = s => s.replace(/[^\p{L}\-]/gu, '');
  // pierwsze wiersze oraz te pisane największą czcionką (w CV dwukolumnowym nazwisko nie zawsze jest pierwsze)
  const wys = l => Math.max(...l.words.map(w => w.h));
  const naglowki = new Set([...linie.slice(0, 6), ...linie.slice(0, 80).sort((a, b) => wys(b) - wys(a)).slice(0, 3)]);
  for (const l of naglowki) {
    // w nagłówku po nazwisku bywa od razu telefon lub e-mail: "Jan Kowalski, tel. 600..."
    const kon = l.words.findIndex((w, i) => /[\d@:|•]/.test(w.text) || (i && /[,;]$/.test(l.words[i - 1].text)));
    const pocz = kon < 0 ? l.words : l.words.slice(0, kon), w = pocz.filter(w => czysc(w.text)), t = pocz.map(w => w.text).join(' ');
    if (kon >= 0 && /(?<!\d)(?:19|20)\d{2}(?!\d)/.test(l.words.map(w => w.text).join(' '))) continue;  // "Firma X, Warszawa 2020"
    const imie = w.some(x => IMIONA.has(fold(czysc(x.text))));
    if (w.length < (imie ? 1 : 2) || w.length > 4 || /\d|[@:]/.test(t) || NIE_NAGLOWEK.test(fold(t)) || SZKOLA.test(fold(t))) continue;
    if (!w.every(x => /^\p{Lu}/u.test(czysc(x.text)))) continue;
    w.forEach(x => { trafione.add(x); fold(czysc(x.text)).split('-').forEach(c => c.length > 2 && nazwa.add(c)); });
    if (w.length > 1) break;
  }
  if (nazwa.size) for (const l of linie) for (const w of l.words)
    if (/^\P{L}*\p{Lu}/u.test(w.text) && fold(czysc(w.text)).split('-').some(c => nazwa.has(c))) trafione.add(w);
}
