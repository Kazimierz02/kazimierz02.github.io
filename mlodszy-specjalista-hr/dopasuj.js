// Czyta wymagania z ogłoszenia i porównuje je z tekstem CV. Czysta logika, bez DOM i bez AI:
// każdy wynik da się wytłumaczyć konkretnym słowem w CV.
import { fold } from '../zamazywarka/dane.js';

// nazwa|synonimy; * = dowolna końcówka; WIELKIE litery do 5 znaków = dokładnie taka pisownia
const SLOWNIK = `
Excel|arkusz* kalkulacyjn*|Google Sheets|arkusz* google
Microsoft Office|ms office|pakiet* office|pakiet* ms|office 365|microsoft 365|M365|O365|word
Microsoft 365|office 365|M365|O365|exchange online
Active Directory|AD|entra id|azure ad
Entra ID|azure ad
Windows Server
Windows|windows 10|windows 11
Linux|ubuntu|debian|centos|red hat|RHEL
macOS|mac os
GPO|group policy|zasad* grup*
Sieci TCP/IP|tcp/ip|DNS|DHCP|LAN|sieci* komputerow*
VPN|forticlient|openvpn|wireguard
Jira|jira service management
Confluence
ITIL
System zgłoszeń|ticket*|system* zgloszen*|jira|servicenow|service now|servicedesk plus|zendesk|freshdesk
MFA|2FA|uwierzytelniani* wieloskladnikow*
MDM|intune|jamf
Intune
Google Workspace|gsuite|g suite
Helpdesk|help desk|service desk|servicedesk|wsparci* uzytkownik*|wsparci* techniczn*|wsparci* it|1 lini*|pierwsz* lini*|it support
Sprzęt komputerowy|sprzet* komputerow*|sprzet* it|hardware|laptop*|stacj* robocz*|stanowisk* komputerow*|serwis* komputer*|diagnostyk* sprzet*|napraw* komputer*|desktop support
Konta i uprawnienia|kont* uzytkownik*|uprawnieni* uzytkownik*|zarzadza* kont*|zarzadza* dostep*|obslug* kont*|active directory|entra id
Ewidencja sprzętu|ewidencj* sprzet*|inwentaryz*|asset management|ewidencj* majatk*
Drukarki|drukar*|urzadze* peryferyjn*
PowerShell
Bash
Python|django|flask|pandas
Java|spring boot|spring
JavaScript|js|typescript|react|angular|vue|node.js
TypeScript
React|react.js|next.js
Vue|vue.js|nuxt
Angular|angularjs
Node.js|nodejs
MySQL|mariadb
PostgreSQL|postgres
Oracle
PHP|laravel|symfony
C#|.net|asp.net
C++
SQL|mysql|postgresql|postgres|t-sql|oracle|mssql|baz* danych
HTML|html5
CSS|css3
Git|github|gitlab
Docker|kontener*
Kubernetes|k8s
AWS|amazon web services
Azure|microsoft azure
VMware|hyper-v|wirtualizacj*
Backup|kopi* zapasow*|veeam
Tableau
Power BI|powerbi|tableau|looker
Analiza danych|analiz* danych|data analysis|analityk* danych
SAP
ERP|SAP|comarch|optima|enova|subiekt|dynamics
Comarch Optima|optima
Enova|enova365
Yardi
Subiekt
Symfonia
Płatnik|platnik
Księgowość|ksiegow*|accounting|rozrachunk*
Fakturowanie|faktur*|invoic*
Rozliczenia najemców|rozlicze* najemc*|rozlicza* najemc*|czynsz*|oplat* eksploatacyjn*|service charge*|tenant*
Należności|naleznosc*|zadluzen*|accounts receivable|zaleglosc*
Windykacja|windykac*|wezwan* do zaplat*|debt collection|credit control
VAT|podatk* vat|JPK
Kadry i płace|kadr* i plac*|kadrow*|payroll|naliczani* wynagrodzen*|plac*
Rekrutacja|rekrut*|recruit*|talent acquisition
Kodeks pracy|kodeks* pracy|praw* pracy
Sprzedaż|sprzeda*|sales|handlow*
Obsługa klienta|obslu* klient*|obslu* uzytkownik*|customer service|doradc* klienta|kontakt* z klient*
Negocjacje|negocj*
Salesforce
CRM|salesforce|hubspot|pipedrive
Marketing|marketing*
Social media|media* spolecznosciow*|facebook ads|meta ads
Facebook Ads|meta ads
Google Ads|adwords
Google Analytics|GA4
SEO|pozycjonowani*
Copywriting|copywrit*
Photoshop|adobe photoshop
Adobe|photoshop|illustrator|indesign
Canva
Figma
AutoCAD|auto cad
SolidWorks|solid works
Zarządzanie projektami|zarzadza* projekt*|project manag*|kierowan* projekt*|PMP|prince2
Zarządzanie zespołem|zarzadza* zespol*|kierowan* zespol*|team lead*|kierowni*
Agile|scrum|kanban
Prince2|prince 2
Magazyn|magazyn*|warehouse|WMS
Logistyka|logisty*|spedyc*|spedyt*|transport*
Zakupy|zakup*|procurement|zaopatrzeni*
Produkcja|produkcj*|produkcyjn*|manufacturing
CNC|obrabiar*
Wózki widłowe|wozk* widlow*|wozk* jezdniow*|UDT|forklift
UDT|uprawnieni* udt
SEP|uprawnieni* sep|uprawnieni* elektryczn*
Spawanie|spaw*|TIG|MIG|MAG
Elektryka|elektry*
Mechanika|mechani*
Kasa fiskalna|kas* fiskaln*|obslu* kas*
HACCP|sanepid*|ksiazeczk* sanepid*
Gastronomia|gastronom*|kuchni*|kuchar*|restaurac*|kelner*|baris*
BHP
Pierwsza pomoc|pierwsz* pomoc*
RODO|GDPR|ochron* danych
Administracja biurowa|prac* biurow*|administracj* biur*|sekretaria*|obieg* dokument*|office manag*
Archiwizacja|archiwiz*
Raportowanie|raport*|reporting
Nauczanie|nauczyciel*|trener*|szkoleni*|korepetyc*|teaching
Pielęgniarstwo|pielegni*
Opieka|opiekun*|opiek* nad`.trim().split('\n').map(l => { const t = l.split('|'); return { nazwa: t[0], terminy: t.map(wzor), zamienniki: t.slice(1).filter(x => !x.includes('*') && fold(x) !== fold(t[0])).slice(0, 3) }; });

const JEZYKI = { angielski: /angielsk|english/, niemiecki: /niemieck|german/, francuski: /francusk|french/, hiszpański: /hiszpansk|spanish/, włoski: /wlosk|italian/, rosyjski: /rosyjsk|russian/, ukraiński: /ukrainsk|ukrainian/, czeski: /czesk|czech/, polski: /jezyk\w* polsk|po polsku|polish/ };
const POZIOMY = [[/\bc2\b|biegl|fluent|native|ojczyst|plynn/, 6], [/\bc1\b|bardzo dobr|(?<!srednio[ -]?)zaawansowan|(?<!pre-)advanced|very good/, 5], [/\bb2\b|upper|dobr|good|swobodn|srodowisk\w* biznes|business environment/, 4], [/\bb1\b|komunikat|sredni|intermediate|communicative/, 3], [/\ba2\b|podstaw|basic/, 2], [/\ba1\b|poczatk|beginner/, 1]];
const CEFR = ['', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const poziom = t => { if (/srednio[ -]?zaawans/.test(t)) return 3; const c = t.match(/\b([abc][12])\b/); if (c) return CEFR.indexOf(c[1].toUpperCase()); return (POZIOMY.find(([r]) => r.test(t)) || [])[1] || 0; };

function wzor(t) {
  const dokl = /^[A-Z0-9]{2,5}$/.test(t), esc = s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  // odmiana: "helpdesku", "Excelem", "w Jirze"
  const odm = s => !/^[a-z]{3,}$/.test(s) ? esc(s) : s.endsWith('a') ? s.slice(0, -1) + '(?:a|y|i|e|ie|ze|o)' : s + "(?:[’']?(?:a|u|em|ie|y|i|ow|ach|ami|om|e|owi))?";
  const r = dokl ? t : fold(t).split(' ').map(s => s.endsWith('*') ? esc(s.slice(0, -1)) + '[\\p{L}\\d]*' : odm(s)).join('[\\s\\-]+');
  return { dokl, re: new RegExp(`(?<![\\p{L}\\d+#])${r}(?![\\p{L}\\d+#])`, 'u') };
}
const ma = (terminy, surowy, zlozony) => terminy.some(t => t.re.test(t.dokl ? surowy : zlozony));

const MIEKKIE = /komunikatywn|prac\w+ w zespol|zespolow|samodzieln|zaangazowan|motywac|kreatywn|odporn|organizac\w* (?:pracy|czasu|wlasn)|skrupulatn|dokladnosc|punktualn|sumienn|rzeteln|nastawieni|kultur\w* osobist|chec\w*|gotowosc|dyspozycyj|odpowiedzialn|myslen|proaktywn|inicjatyw|team player|communication skills|zdolnosci interpersonaln|umiejetnosci komunikacyjn|umiejetnosc\w* (?:\w+ )?wspolprac|latwosc/;
export const CHRONIONE = /\bw wieku\b|\bwiek\b|\bdo \d+ (?:lat|roku) zycia|mlod(?:a|y|ego|ej) (?:osob|kobiet|mezczyzn)|\bkobiet|\bmezczyzn|stan\w* cywiln|bezdzietn|narodowosc|wyznani|orientacj\w* seksualn|niepelnosprawn|\bciaz(?:a|y|e)\b/;
const WYPELNIACZ = /^(?:znajom|umiejet|doswiadcz|minim|najmn|praca|pracy|oraz|bardz|dobr|mile|widzian|podstaw|stanowisk|podobn|branz|obszar|zakres|zwiazan|lat|rok|roczn|letni|wymag|posiad|biegl|wiedz|poziom|stopni|tym|jako|przy|dla|lub|albo|itp|itd|inn|np|min|co|w|z|i|na|do|o|a|od|ze|we|the|and|of|in|with|or|experience|knowledge|year|years|strong|good|ability|skills|atut|dodatkow|plus|swobod|praktycz|obslug|kandydat|osob|zawodow|jest|bedzie|sie|jezyk|innych|srodowisk|narzedz|program|system|rozumien|zasad|problem|typow|uzytkownik|podstawow|proces|management|swoj|wlasn|firmow|rozwiazyw|przygotow|codzien|aktual|wazn|uprawnien|preferowan|kierunk|kierunek|pokrewn)/;
const rdzen = s => s.length > 7 ? s.slice(0, -3) : s.length > 5 ? s.slice(0, -2) : s.length > 3 ? s.slice(0, -1) : s;

// ---------- wymagania z ogłoszenia ----------
const N_MUSI = /wymagan|wymagamy|oczekuj|oczekiwani|kogo szukamy|szukamy|twoj profil|profil kandydat|requirements|required skills|what we expect|must have|niezbedn|aplikuj,? jesli|co powinien|czego potrzebujesz|^(?:jezyki|languages)$/;
const N_MILE = /mile widzian|dodatkow\w+ atut|atutem|nice to have|bedzie plusem|dodatkowo docenimy|preferowan/;
const N_ZADANIA = /obowiazk|twoje zadania|^zadania|zakres (?:prac|zadan|obow)|czym bedziesz|bedziesz odpowiad|responsibilit|your role|what you.ll do|twoja rola/;
const N_OFERTA = /oferujemy|co oferuj|benefit|we offer|zapewniamy|zyskasz|dlaczego/;
const N_INNE = /o nas|o firmie|kim jestesmy|about us|proces rekrutac|aplikuj|klauzul|administratorem|dodatkowe informacje|siedziba|tak (?:organizujemy|pracujemy)|technologie|o projekcie|job description|opis stanowiska|informacje organizacyjne|office location/;

const czysc = l => l.replace(/^[\s\-–—*·o]*(?:\d+[.)]\s+)?(?=\S)/, m => /o$/.test(m) ? 'o' : '').trim();
/** Rozpoznaje nagłówek sekcji. "# " na początku to nagłówek ze strony WWW. */
function naglowek(l) {
  const md = /^#\s/.test(l), t = l.replace(/^#\s+/, ''), f = fold(t), glowa = f.split(':')[0].trim(), krotka = f.length < 60 && f.split(' ').length <= 7;
  // bez dwukropka nagłówkiem jest tylko wiersz, w którym poza samym hasłem prawie nic nie zostaje
  const reszta0 = [N_MUSI, N_MILE, N_ZADANIA, N_OFERTA, N_INNE].reduce((x, r) => x.replace(r, ''), f).replace(/\b(?:nasze|nasz|twoje|twoj|od|kandydat\w*|ciebie|cie|czego|co|jakie|sa|to|dla|na|tym|stanowisku|glowne|ci|my|z|w|i|zakres)\b/g, '').replace(/[^a-z]/g, '');
  const jest = md || (krotka && !/\d/.test(f) && (/[:?]$/.test(t) || (reszta0.length <= 8 && !SLOWNIK.some(s => ma(s.terminy, t, f))))) || (t.includes(':') && glowa.split(' ').length <= 6);
  const typ = !jest ? null : N_MILE.test(glowa) ? 'mile' : N_ZADANIA.test(glowa) ? 'zadania' : N_MUSI.test(glowa) ? 'musi' : N_OFERTA.test(glowa) ? 'oferta' : N_INNE.test(glowa) || md ? 'inne' : null;
  const reszta = t.includes(':') ? t.slice(t.indexOf(':') + 1).trim() : '';
  // "Wykształcenie wyższe, preferowane kierunki: finanse" to wymaganie z dopiskiem, nie nagłówek
  if (typ === 'mile' && !md && reszta && /[,(]\s*(?:mile widzian|preferowan)/.test(glowa)) return null;
  // "Mile widziane prawo jazdy" to wymaganie, nie nagłówek
  if (typ === 'mile' && !md && !reszta && !/:$/.test(t) && f.replace(N_MILE, '').replace(/[^a-z]/g, '').length > 4) return { zdanie: true };
  return typ && { typ, reszta };
}
/** Wiersze jednej sekcji, np. sekcja(tekst, 'zadania'). */
export function sekcja(tekst, typ) {
  const out = []; let tryb = null;
  for (const l0 of tekst.split('\n')) { const l = /^#\s/.test(l0) ? l0.trim() : czysc(l0); if (l.length < 3) continue; const n = naglowek(l); if (n?.typ) { tryb = n.typ; if (tryb === typ && n.reszta) out.push(n.reszta); } else if (tryb === typ) out.push(l.replace(/[.,;]+$/, '')); }
  return out;
}

export function wymagania(tekst) {
  let linie = tekst.replace(/\r/g, '').replace(/[•●▪■◦✓✔➤►]/g, '\n').split(/\n|;\s+/).map(l => /^#\s/.test(l) ? l.trim() : czysc(l)).filter(l => l.length > 2);
  if (linie.length < 4) linie = linie.flatMap(l => l.split(/(?<=[\p{L}\d]{3}[.!])(?<!(?:^|[^\p{L}])(?:kat|min|max|ang|woj|tel|mgr|inż|wyk)\.)\s+(?=\p{Lu})/u));
  const out = [], luzem = []; let tryb = null, byl = false;
  const dodaj = (l, rodzaj, cel) => {
    // "2 lata doświadczenia (mile widziane nieruchomości)": pierwsza część zostaje konieczna, dopisek jest mile widziany
    const z = fold(l), i = rodzaj === 'musi' && z.length === l.length ? z.search(/[,(;]\s*(?:mile widzian|preferowan)/) : -1;
    if (i > 3) { const a = l.slice(0, i).trim(), b = l.slice(i + 1).replace(/\)\s*[.,;]?\s*$/, '').trim().replace(/^mile widzian\p{L}*\s+/iu, ''), ra = rozloz(a); if ((ra.el.length || ra.miekkie) && fold(b).replace(N_MILE, '').replace(/[^a-z]/g, '').length > 5) { dodaj(a, 'musi', cel); dodaj(b, 'mile', cel); return; } }
    l = l.replace(/[.,;]+$/, '').trim(); if (l.length < 3 || cel.some(w => w.tekst === l)) return;
    const f = fold(l), ch = CHRONIONE.test(f);
    // krótki tag ("Active Directory"), który już wynika z wcześniejszego wymagania, pomijamy
    if (!ch && l.split(' ').length <= 3 && cel.length) { const n = rozloz(l).el.map(e => e.nazwa), byly = new Set(cel.flatMap(w => rozloz(w.tekst).el.map(e => e.nazwa))); if (n.length && n.every(x => byly.has(x))) return; }
    cel.push({ tekst: l, rodzaj: ch ? 'pomin' : N_MILE.test(f) ? 'mile' : rodzaj, chronione: ch });
  };
  for (const l of linie) {
    const f = fold(l), n = naglowek(l), chce = tryb === 'musi' || tryb === 'mile';
    if (n?.zdanie) { dodaj(l, 'mile', byl && (chce || !tryb) ? out : luzem); continue; }
    if (n) { tryb = n.typ; if (tryb === 'musi' || tryb === 'mile') { byl = true; if (n.reszta) dodaj(n.reszta, tryb, out); } continue; }
    if (chce) dodaj(l, tryb, out);
    else if (!tryb && (/wymag|znajom|doswiadcz|umiej|prawo jazdy|wyksztalc|jezyk|angielsk|mile widz/.test(f) || SLOWNIK.some(s => ma(s.terminy, l, f)))) dodaj(l, 'musi', luzem);
  }
  return byl && out.length ? out : [...luzem, ...out];
}

/** Rozkłada jedno wymaganie na rzeczy, których szukamy w CV. */
export function rozloz(tekst) {
  const f = fold(tekst), el = [];
  if (CHRONIONE.test(f)) return { el, chronione: true };
  const jez = Object.entries(JEZYKI).filter(([, r]) => r.test(f)), pj = /prawo jazdy|driving licen/.test(f);
  for (const [n, r] of jez) if (n !== 'polski') { const p = poziom(f); el.push({ typ: 'jezyk', nazwa: `${n}${p ? ' ' + CEFR[p] : ''}`, re: r, poziom: p }); }
  if (pj) { const k = (f.match(/kat\w*\.?\s*([a-e]\+?e?)\b/) || [])[1]; el.push({ typ: 'prawko', nazwa: 'prawo jazdy' + (k ? ' ' + k.toUpperCase() : ''), kat: k }); }
  if (/wyksztalceni|\bstudi(?:a|ow)\b|dyplom|degree/.test(f)) el.push({ typ: 'edukacja', nazwa: /sredni/.test(f) && !/wyzsz/.test(f) ? 'wykształcenie średnie' : 'wykształcenie wyższe', min: /sredni/.test(f) ? 1 : /student|w trakcie/.test(f) ? 2 : 3 });
  const br = f.match(/\b(?:w|z) (?:branz\w+|sektorze|sektora)\s+(?!i\b|lub\b|oraz\b)([a-z\-]{4,})/);
  if (br) el.push({ typ: 'branza', nazwa: 'branża: ' + (f.length === tekst.length ? tekst.substr(f.indexOf(br[1], br.index), br[1].length).toLowerCase() : br[1]), re: new RegExp(`(?<![\\p{L}\\d])${rdzen(br[1])}`, 'u') });
  const lata = /doswiadcz|staz|experience|stanowisk|praktyk/.test(f) && ileLat(f);
  if (lata) el.push({ typ: 'lata', nazwa: `min. ${lata} ${lata === 1 ? 'rok' : lata % 1 || (lata > 1 && lata < 5) ? 'lata' : 'lat'} doświadczenia`, lata });
  const um = SLOWNIK.filter(s => ma(s.terminy, tekst, f)), nazwy = new Set();
  // gdy jedno hasło zawiera drugie, zostawiamy to, którego nazwa stoi wprost w ogłoszeniu
  const wprost = um.filter(s => s.terminy[0].re.test(s.terminy[0].dokl ? tekst : f));
  // pozostałe hasła dodajemy, gdy opisują inny fragment zdania, np. "fakturowaniem, należnościami i windykacją"
  const gdzie = s => { for (const t of s.terminy) { const m = t.re.exec(t.dokl ? tekst : f); if (m) return [m.index, m.index + m[0].length]; } return [0, 0]; }, zajete = [];
  const rozne = [...wprost, ...um.filter(s => !wprost.includes(s))].filter(s => { const [a, b] = gdzie(s); if (zajete.some(([x, y]) => a < y && b > x)) return wprost.includes(s); zajete.push([a, b]); return true; });
  for (const s of rozne) if (!nazwy.has(s.nazwa)) { nazwy.add(s.nazwa); el.push({ typ: 'slownik', nazwa: s.nazwa, terminy: s.terminy, zamienniki: s.zamienniki }); }
  if (!nazwy.size && !el.some(e => e.typ !== 'lata' && e.typ !== 'branza')) {
    if (MIEKKIE.test(f) || jez.length) return { el: el.length ? el : [], miekkie: !el.length };
    const slowa = [...new Set((f.match(/[a-z][a-z0-9+#.\-]*[a-z0-9+#]/g) || []).filter(s => s.length > 2 && !WYPELNIACZ.test(s) && s !== br?.[1]))].slice(0, 6);
    if (slowa.length) el.push({ typ: 'slowa', dowolne: /,.*\b(?:lub|albo|or)\b/.test(f), nazwa: slowa.map(x => f.length === tekst.length ? tekst.substr(f.indexOf(x), x.length).toLowerCase() : x).join(', '), slowa: slowa.map(s => new RegExp(`(?<![\\p{L}\\d])${rdzen(s).replace(/[.+?^${}()|[\]\\]/g, '\\$&')}`, 'u')) });
  }
  return { el, albo: /(?<!\p{L})(?:lub|albo|np|or|ewentualnie)(?!\p{L})|\//u.test(f.replace('tcp/ip', '')), miekkie: !el.length };
}
function ileLat(f) {
  const m = f.match(/(\d+(?:[.,]\d)?)\s*(?:[-–]\s*\d+\s*)?\+?\s*(?:-?\s*letni|lat\b|lata\b|rok|year)/);
  if (m) return parseFloat(m[1].replace(',', '.'));
  const s = f.match(/\b(dwu|trzy|cztero|piecio)\s*-?letni/); if (s) return { dwu: 2, trzy: 3, cztero: 4, piecio: 5 }[s[1]];
  return /poltor(?:a|ej) rok/.test(f) ? 1.5 : /pol rok/.test(f) ? .5 : /\broczn|\b(?:rok|roku)\b/.test(f) ? 1 : 0;
}

// ---------- staż z zakresów dat w CV ----------
const MIES = { sty: 1, lut: 2, mar: 3, kwi: 4, maj: 5, cze: 6, lip: 7, sie: 8, wrz: 9, paz: 10, lis: 11, gru: 12, jan: 1, feb: 2, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const D = '(?:(\\d{1,2})\\s?[./]\\s?|(sty|lut|mar|kwi|maj|cze|lip|sie|wrz|paz|lis|gru|jan|feb|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?\\s+)?((?:19|20)\\d{2})(?:\\s?r\\.?)?';
const TERAZ = 'obecnie|nadal|teraz|dzis|do dzis|present|now|current|aktualnie';
const ZAKRES = new RegExp(`${D}\\s*(?:[-–—]|do|to)+\\s*(?:${D}|(${TERAZ}))|(?:\\bod|since)\\s+${D}`, 'g');
const S_PRACA = /doswiadczeni|zatrudnieni|przebieg\w* (?:kariery|pracy)|experience|employment|work history|praktyki|staze/;
const S_INNE = /^(?:wyksztalceni|edukacj|education|kurs|szkoleni|certyf|courses|certif|umiejetnosc|skills|jezyki|languages|zainteresowan|hobby|projekt|profil|o mnie|osiagniec|achievements)/;
const NAUKA = /uniwersytet|politechnik|akademi|\bszkol|uczelni|liceum|technikum|studia|university|college|kierunek|licencjat|magister|matur|kurs\b/;
export const staz = (linie, teraz = new Date()) => okresy(linie, teraz).mies.size / 12;
/** Prace z datami: { mies: Set miesięcy, prace: [{ opis, n }] } */
export function okresy(linie, teraz = new Date()) {
  const prace = [], mies = new Set(), koniec = teraz.getFullYear() * 12 + teraz.getMonth(); let sek = null;
  const maSekcje = linie.some(l => l.z.length < 45 && S_PRACA.test(l.z) && !/\d/.test(l.z));
  linie.forEach((l, i) => {
    if (l.z.length < 45 && !/\d/.test(l.z)) { if (S_PRACA.test(l.z)) sek = 'praca'; else if (S_INNE.test(l.z)) sek = 'inne'; }
    if (maSekcje ? sek !== 'praca' : NAUKA.test(l.z + ' ' + (linie[i + 1]?.z || ''))) return;
    if (NAUKA.test(l.z)) return;
    for (const m of l.z.matchAll(ZAKRES)) {
      const mk = (a, b, r, dom) => +r * 12 + ((+a || MIES[b] || dom) - 1);
      const od = m[3] ? mk(m[1], m[2], m[3], 1) : mk(m[8], m[9], m[10], 1), do_ = m[7] || m[10] ? koniec : mk(m[4], m[5], m[6], m[1] || m[2] ? 1 : 12);
      if (od > do_ || do_ - od > 600 || od > koniec) continue;
      for (let k = od; k <= Math.min(do_, koniec); k++) mies.add(k);
      const reszta = l.t.length === l.z.length ? (l.t.slice(0, m.index) + ' ' + l.t.slice(m.index + m[0].length)).replace(/^[\s:,;|()–\-]+|[\s:,;|()–\-]+$/g, '') : '', dat = l.t.length === l.z.length ? l.t.substr(m.index, m[0].length) : m[0];
      prace.push({ okres: dat.trim(), opis: reszta.length > 2 ? reszta : linie[i + 1]?.t || '', n: Math.min(do_, koniec) - od + 1 });
    }
  });
  return { mies, prace };
}

// ---------- ocena ----------
/** linie: [{t: tekst bez danych osobowych, z: to samo po fold()}] */
export function przygotuj(teksty) { const linie = teksty.map(t => ({ t, z: fold(t) })); return { linie, lata: staz(linie), znaki: teksty.join('').length }; }
export const lat = x => { const n = Math.round(x * 10) / 10; return `${String(n).replace('.', ',')} ${n === 1 ? 'rok' : n % 1 || (n > 1 && n < 5) ? 'roku' : 'lat'}`.replace(/^([234]) roku/, '$1 lata'); };

/** Najwyższy poziom języka w CV i wiersz, z którego go odczytano. */
function jezykWCv(re, cv) {
  const wsz = cv.linie.map((l, i) => ({ l, i })).filter(({ l }) => re.test(l.z)); if (!wsz.length) return null;
  let naj = 0, dow = wsz[0].l;
  for (const { l, i } of wsz) { const po = l.z.slice(l.z.search(re)), nast = cv.linie[i + 1]?.z || ''; const p = poziom(po.split(/[,;|]\s*(?=\p{L}{5})/u)[0]) || (nast.length < 25 ? poziom(nast) : 0); if (p > naj) { naj = p; dow = l; } }
  return { naj, dow };
}
function element(e, cv) {
  const szukaj = f => cv.linie.find(f), jest = (l, uwaga) => ({ v: 1, dowod: l.t, uwaga }), brak = { v: 0 };
  if (e.typ === 'slownik') { const l = szukaj(l => ma(e.terminy, l.t, l.z)); return l ? jest(l) : brak; }
  if (e.typ === 'branza') { const l = szukaj(l => e.re.test(l.z)); return l ? jest(l) : brak; }
  if (e.typ === 'slowa') {
    const tr = e.slowa.map(r => szukaj(l => r.test(l.z))).filter(Boolean), v = e.dowolne && tr.length ? 1 : tr.length / e.slowa.length;  // "finanse, ekonomia lub rachunkowość": wystarczy jedno
    return tr.length ? { v: v >= .75 ? 1 : v, dowod: tr[0].t } : brak;
  }
  if (e.typ === 'jezyk') {
    const p = jezykWCv(e.re, cv); if (!p) return brak; const { naj, dow } = p;
    if (!e.poziom || naj >= e.poziom) return jest(dow);
    return { v: .5, dowod: dow.t, uwaga: naj ? `w CV ok. ${CEFR[naj]}, wymagane ${CEFR[e.poziom]}` : 'poziom niepodany w CV' };
  }
  if (e.typ === 'prawko') {
    const l = szukaj(l => /prawo jazdy|prawa jazdy|driving licen/.test(l.z)); if (!l) return brak;
    return !e.kat || new RegExp(`(?<![a-z])${e.kat.replace('+', '\\+')}(?![a-z])`).test(l.z.replace(/prawo jazdy/, '')) ? jest(l) : { v: .5, dowod: l.t, uwaga: 'sprawdź kategorię' };
  }
  if (e.typ === 'edukacja') {
    const wyz = szukaj(l => /\bmgr\b|\binz\.|magister|licencjat|uniwersytet|politechnik|akademi[aei]\b|wyzsz\w+ szkol|szkol\w+ wyzsz|studia|bachelor|master'?s|university/.test(l.z));
    const sr = szukaj(l => /liceum|technikum|matur|wyksztalcenie srednie|high school/.test(l.z));
    if (e.min === 1) return wyz || sr ? jest(wyz || sr) : brak;
    if (!wyz) return brak;
    const i = cv.linie.indexOf(wyz), ok = cv.linie.slice(Math.max(0, i - 1), i + 2).map(l => l.z).join(' ');
    return e.min === 3 && new RegExp(TERAZ + '|w trakcie|student').test(ok) ? { v: .5, dowod: wyz.t, uwaga: 'studia w toku' } : jest(wyz);
  }
  if (e.typ === 'lata') return !cv.lata ? { v: .5, nieznane: true, uwaga: 'nie udało się policzyć stażu z dat' }
    : { v: cv.lata + .1 >= e.lata ? 1 : cv.lata / e.lata >= .5 ? .5 : 0, uwaga: `łączny staż z dat: ok. ${lat(cv.lata)}` };
}

export function ocen(wym, cv) {
  const { el, albo, miekkie, chronione } = rozloz(wym.tekst);
  if (chronione) return { status: 'pomin' };
  if (miekkie) return { status: 'rozmowa' };
  const w = el.map(e => ({ e, ...element(e, cv) })), um = w.filter(x => x.e.typ === 'slownik'), reszta = w.filter(x => x.e.typ !== 'slownik');
  const cz = reszta.map(x => x.v); if (um.length) cz.push(albo ? Math.max(...um.map(x => x.v)) : um.reduce((a, x) => a + x.v, 0) / um.length);
  const v = cz.reduce((a, b) => a + b, 0) / cz.length;
  const brakuje = v < 1 ? w.filter(x => !x.v).map(x => x.e.nazwa) : [];
  const KROTKO = { lata: 'Staż', edukacja: 'Studia', prawko: 'Prawo jazdy', slowa: 'Słowa z oferty', branza: 'Branża' };
  const skladowe = w.map(({ e, v, uwaga }) => ({ typ: e.typ, nazwa: KROTKO[e.typ] || e.nazwa, pelna: e.nazwa, v, uwaga, zamienniki: e.zamienniki || [], lata: e.lata }));
  return { v, skladowe, albo, status: w.every(x => x.nieznane) ? 'sprawdz' : v > .99 ? 'tak' : v >= .3 ? 'czesc' : 'nie', dowody: [...new Set(w.filter(x => x.dowod).map(x => x.dowod))].slice(0, 2), uwagi: w.map(x => x.uwaga).filter(Boolean), brakuje };
}

export const KATEGORIE = ['Doświadczenie', 'Umiejętności i narzędzia', 'Języki', 'Wykształcenie', 'Uprawnienia', 'Cechy osobiste'];
export function kategoria(tekst) {
  const { el, miekkie } = rozloz(tekst), f = fold(tekst), ma1 = t => el.some(e => e.typ === t);
  if (miekkie) return 'Cechy osobiste';
  if (ma1('lata')) return 'Doświadczenie'; if (ma1('jezyk')) return 'Języki'; if (ma1('edukacja')) return 'Wykształcenie';
  if (ma1('prawko') || /certyfik|\buprawnieni[ae]\b(?! uzytk)|ksiazeczk/.test(f) || el.some(e => ['UDT', 'SEP', 'HACCP'].includes(e.nazwa))) return 'Uprawnienia';
  return /doswiadcz|experience|praktyk[ai]\b/.test(f) ? 'Doświadczenie' : 'Umiejętności i narzędzia';
}
/** Waga wymagania: z suwaka (1-5) albo domyślna, must have 3 i nice to have 1. */
export const wagaDomyslna = w => w.rodzaj === 'musi' ? 3 : 1;
export const waga = o => o.w.waga || wagaDomyslna(o.w);
const srednia = l => { const s = l.reduce((a, o) => a + waga(o), 0); return s ? Math.round(100 * l.reduce((a, o) => a + waga(o) * o.v, 0) / s) : null; };
/** Ogólna ocena na podstawie samego CV. Podpowiedź dla rekrutera, nie decyzja. */
export function werdykt(r) {
  if (r.wynik === null) return null;
  if (r.musi ? r.musiOk === r.musi : r.wynik >= 75) return { typ: 'tak', tekst: 'Mocny fit' };
  return r.wynik >= 50 ? { typ: 'czesc', tekst: 'Warto zrobić calla' } : { typ: 'nie', tekst: 'Słaby fit' };
}

/** Podsumowanie kandydata: co ma, czego brakuje, o co dopytać. */
export function podsumujKandydata(r) {
  const nazwy = o => { const n = rozloz(o.w.tekst).el.filter(e => e.typ !== 'slowa').map(e => e.nazwa); return n.length ? n : [o.w.tekst]; }, uniq = l => [...new Set(l)].slice(0, 6).join(', ');
  const st = (...s) => r.linia.filter(o => s.includes(o.status)), mile = r.linia.filter(o => o.w.rodzaj !== 'musi');
  return { zdanie: [r.musi ? `Spełnia ${r.musiOk} z ${r.musi} wymagań koniecznych` : '', mile.length ? `${r.musi ? '' : 'Spełnia '}${mile.filter(o => o.status === 'tak').length} z ${mile.length} mile widzianych` : ''].filter(Boolean).join(' i ') + '.',
    ma: uniq(st('tak').flatMap(nazwy)), brak: uniq(st('nie').flatMap(nazwy)), dopytaj: uniq(st('czesc', 'sprawdz').map(o => o.brakuje?.length && o.status === 'czesc' ? o.brakuje.join(', ') : o.w.tekst)), rozmowa: uniq(r.oceny.filter(o => o.status === 'rozmowa').map(o => o.w.tekst)) };
}

const zdanie = t => t[0].toUpperCase() + t.slice(1);
/** Dlaczego wymaganie nie jest w pełni spełnione, zwykłym zdaniem. */
function powod(o) {
  const z = o.albo && o.skladowe.filter(x => x.typ === 'slownik').some(x => x.v === 1) ? o.skladowe.filter(x => x.typ !== 'slownik') : o.skladowe;
  return z.filter(x => x.v < 1).map(x => x.typ === 'slownik' ? `W CV nie ma: ${x.nazwa}.${x.zamienniki.length ? ` Szukałem też: ${x.zamienniki.join(', ')}.` : ''}`
    : x.typ === 'jezyk' ? (x.v ? (x.uwaga.startsWith('poziom') ? `${zdanie(x.pelna.split(' ')[0])} jest w CV, ale bez podanego poziomu.` : `Za niski poziom języka: ${x.uwaga}.`) : `W CV nie ma języka: ${x.pelna}.`)
    : x.typ === 'edukacja' ? (x.v ? 'Studia są jeszcze w toku, a oferta wymaga ukończonych.' : x.pelna.endsWith("średnie") ? "W CV nie ma informacji o szkole średniej ani studiach." : "W CV nie ma ukończonych studiów ani uczelni, a oferta wymaga wykształcenia wyższego.")
    : x.typ === 'prawko' ? (x.v ? 'Prawo jazdy jest, ale bez wymaganej kategorii.' : `W CV nie ma informacji o prawie jazdy${x.pelna.length > 11 ? ' kat.' + x.pelna.slice(11) : ''}.`)
    : x.typ === 'branza' ? `W CV nie widać pracy w tej branży (${x.pelna.replace('branża: ', '')}).`
    : x.typ === 'lata' ? (x.uwaga.startsWith('nie') ? 'Nie da się policzyć stażu, bo w CV brakuje czytelnych dat pracy.' : `Za krótki staż: oferta wymaga ${x.pelna.replace(' doświadczenia', '')}, a ${x.uwaga.replace('łączny staż z dat:', 'z dat w CV wychodzi')}.`)
    : `W CV ${x.v ? 'brakuje części słów' : 'nie ma słów'} z oferty: ${x.pelna}.`).join(' ');
}
/** Pełne uzasadnienie. Punkty strat i wynik zawsze sumują się do 100. */
export function uzasadnij(r) {
  const suma = r.linia.reduce((a, o) => a + waga(o), 0), cel = 100 - r.wynik;
  const straty = r.linia.filter(o => o.v < 1).map(o => { const d = 100 * waga(o) * (1 - o.v) / suma; return { o, pkt: Math.floor(d), reszta: d % 1, dlaczego: powod(o) }; });
  let brak = cel - straty.reduce((a, x) => a + x.pkt, 0);
  for (const x of [...straty].sort((a, b) => b.reszta - a.reszta)) if (brak-- > 0) x.pkt++;
  straty.sort((a, b) => b.pkt - a.pkt || (a.o.w.rodzaj === 'mile') - (b.o.w.rodzaj === 'mile'));
  for (const x of straty) x.nazwa = x.o.brakuje.length && (!x.o.albo || !x.o.skladowe.some(k => k.v)) ? x.o.skladowe.filter(k => !k.v).map(k => k.typ === 'slowa' ? x.o.w.tekst : k.typ === 'lata' ? 'staż' : k.pelna).join(x.o.albo && !x.o.skladowe.some(k => k.typ === 'branza' && !k.v) ? ' lub ' : ', ') : x.o.w.tekst;
  const kr = t => t.length > 48 ? t.slice(0, 46).replace(/\s\S*$/, '') + '…' : t, p = podsumujKandydata(r);
  const wstep = !straty.length ? 'Dowozi wszystkie wymagania z oferty, które da się sprawdzić w CV. Kandydat na shortlistę.'
    : `${p.zdanie} Najwięcej punktów traci za: ${straty.slice(0, 3).map(x => `${kr(x.nazwa)} (−${x.pkt})`).join(', ')}.${r.werdykt.typ === 'nie' ? ' Na podstawie samego CV to za mało, żeby iść dalej w procesie.' : r.werdykt.typ === 'czesc' ? ' Reszta się zgadza, więc te punkty warto domknąć na callu.' : ''}`;
  return { wstep, straty, plusy: r.linia.filter(o => o.v >= 1), rozmowa: r.oceny.filter(o => o.status === 'rozmowa').map(o => o.w.tekst) };
}

/** Head to head: kto ma przewagę i w czym. a, b to pozycje z ranking(). */
export function porownaj(a, b) {
  const pary = a.linia.map((o, i) => ({ w: o.w, a: o, b: b.linia[i] })), kr = t => t.length > 60 ? t.slice(0, 58).replace(/\s\S*$/, '') + '…' : t, nazwy = l => l.map(p => kr(p.w.tekst));
  const lepszyA = pary.filter(p => p.a.v > p.b.v), lepszyB = pary.filter(p => p.b.v > p.a.v), obaBrak = pary.filter(p => p.a.v < 1 && p.b.v < 1 && p.a.v === p.b.v), r = a.wynik - b.wynik;
  return { pary, atutyA: nazwy(lepszyA), atutyB: nazwy(lepszyB), obaBrak: nazwy(obaBrak),
    tekst: !r ? `Remis: ${a.k.nazwa} i ${b.k.nazwa} mają po ${a.wynik} pkt. Decyduje rozmowa.` : `${(r > 0 ? a : b).k.nazwa} prowadzi o ${Math.abs(r)} pkt (${Math.max(a.wynik, b.wynik)} do ${Math.min(a.wynik, b.wynik)}).` };
}

export function ranking(wym, kandydaci) {
  const akt = wym.filter(w => w.rodzaj !== 'pomin' && w.tekst.trim()).map(w => ({ w, kat: kategoria(w.tekst) })).sort((a, b) => (a.w.rodzaj === 'mile') - (b.w.rodzaj === 'mile'));
  return kandydaci.map(k => {
    const oceny = akt.map(({ w, kat }) => ({ w, kat, ...ocen(w, k.cv) })).filter(o => o.status !== 'pomin'), licz = oceny.filter(o => o.v !== undefined), musi = licz.filter(o => o.w.rodzaj === 'musi');
    const kategorie = KATEGORIE.map(nazwa => { const l = oceny.filter(o => o.kat === nazwa), z = l.filter(o => o.v !== undefined); return { nazwa, oceny: l, wynik: srednia(z), ok: z.filter(o => o.status === 'tak').length, n: z.length }; }).filter(c => c.oceny.length);
    const r = { k, oceny, kategorie, wynik: srednia(licz), musi: musi.length, musiOk: musi.filter(o => o.status === 'tak').length };
    licz.forEach((o, i) => { o.nr = i + 1; }); r.linia = licz;
    return { ...r, werdykt: werdykt(r) };
  }).sort((a, b) => b.wynik - a.wynik || b.musiOk - a.musiOk || a.k.nr - b.k.nr);
}

// ---------- fakty o kandydacie do raportu końcowego (nie zmieniają scoringu) ----------
const TYLKO_RAPORT = `
CIT|podatk* dochodow* od osob prawn*
PIT
Księga główna|ksieg* glown*|general ledger
Rozrachunki|rozrachunk*
Zamknięcie miesiąca|zamkniec* miesiac*|month end
Zamknięcie roku|zamkniec* rok*|zamyk* rok*|year end
Sprawozdania finansowe|sprawozda* finansow*|financial statement*
Cash flow|przeplyw* pieniezn*
Środki trwałe|srodk* trwal*|amortyzacj*
Podatek odroczony|podat* odroczon*|deferred tax
Różnice kursowe|roznic* kursow*
MSSF|IFRS|MSR
Audyt|audyt*
Sprawozdania do GUS i NBP|GUS|NBP
Nieruchomości|nieruchomosc*|real estate
Tabele przestawne|tabel* przestawn*|pivot*
Power Query
Reklamacje|reklamacj*`.trim().split('\n').map(l => { const t = l.split('|'); return { nazwa: t[0], terminy: t.map(wzor) }; });
// słowa, które w CV zwykle opisują branżę firmy albo zwykłe zdanie, a nie skill: pokazujemy je tylko, gdy oferta o nie pyta
const OGOLNE = new Set(['Zakupy', 'Produkcja', 'Opieka', 'Mechanika', 'Elektryka', 'Logistyka', 'Magazyn', 'Nauczanie', 'Raportowanie', 'Marketing', 'Sprzedaż', 'ERP', 'Spawanie']);
const FIRMA = /\bsp\.? ?z ?o|\bs\. ?a\.|\bspolk|\bhurtowni|\bsklep\b|\bmarket\b/;
/** Konkretne umiejętności z CV: [{ nazwa, dowod, zOferty }] */
export function skille(cv, wym = []) {
  const zOferty = new Set(wym.filter(w => w.rodzaj !== 'pomin').flatMap(w => rozloz(w.tekst).el.filter(e => e.typ === 'slownik').map(e => e.nazwa))), out = [];
  for (const s of [...SLOWNIK, ...TYLKO_RAPORT]) {
    const o = zOferty.has(s.nazwa); if (OGOLNE.has(s.nazwa) && !o) continue;
    const l = cv.linie.find(l => (o || !FIRMA.test(l.z)) && ma(s.terminy, l.t, l.z)); if (l) out.push({ nazwa: s.nazwa, dowod: l.t, zOferty: o });
  }
  return out;
}
/** Staż, wykształcenie, języki i prawo jazdy jednym zdaniem każde. */
const KURS = /certyf|\bkurs(?:y|u|ow|em|ach)?\b|szkoleni|egzamin|dyplom|\bacca\b|\bcima\b|\bcfa\b|\bistqb\b|\bprince/;
/** Kursy i certyfikaty: wiersze z CV, bez samych nagłówków. */
export const kursy = cv => [...new Set(cv.linie.filter(l => KURS.test(l.z) && l.t.length > 12 && l.t.length < 150 && !/^(?:kursy|szkolenia|certyfikaty)[^\d]{0,30}:?$/.test(l.z)).map(l => l.t.replace(/^[•\-–]\s*/, '')))].slice(0, 6);
/** Czy CV ma ślad danego obowiązku z oferty: 1 wyraźny, 0.5 częściowy, 0 brak. Nie wpływa na scoring. */
export function slad(zadanie, cv) {
  const f = fold(zadanie), rdz = [...new Set((f.replace(/\([^)]*\)?/g, ' ').match(/[a-z][a-z\-]{3,}/g) || []).filter(s => !WYPELNIACZ.test(s) && !/^(?:sporzadz|zapewn|biezac|innych|niezbedn|wymagan|przewidz|zycz|scisl|celu|szczegol|powierz|cykliczn|realiz|dokon|pozostal|przedstaw|czlonk|dbani|tworzeni|udzial|prowadz|wspolprac|okres|zgodn|terminow|precyz|pelne|dokladn|firm|dokument|osob|zadan)/.test(s)).map(s => s.slice(0, Math.max(5, Math.min(7, s.length - 2)))))].slice(0, 10);
  const slownik = [...TYLKO_RAPORT, ...SLOWNIK].filter(s => !OGOLNE.has(s.nazwa) && s.nazwa !== 'Księgowość' && ma(s.terminy, zadanie, f));
  const traf = slownik.filter(s => cv.linie.some(l => ma(s.terminy, l.t, l.z))).length, ile = rdz.filter(r => cv.linie.some(l => new RegExp(`(?<![a-z])${r}`).test(l.z))).length;
  // jedno ogólne hasło (np. faktury) to najwyżej częściowy ślad
  const pewne = slownik.length > 1 || slownik.some(s => TYLKO_RAPORT.includes(s)), v = Math.max(rdz.length ? ile / rdz.length : 0, slownik.length ? traf / slownik.length * (pewne ? 1 : .2) : 0); return v >= .5 ? 1 : v >= .25 ? .5 : 0;
}
export function fakty(cv) {
  const wyz = element({ typ: 'edukacja', min: 3 }, cv), sr = element({ typ: 'edukacja', min: 1 }, cv), pj = element({ typ: 'prawko' }, cv);
  return { staz: cv.lata ? `ok. ${lat(cv.lata)}` : 'brak czytelnych dat', edukacja: wyz.v === 1 ? 'wyższe' : wyz.v ? 'studia w toku' : sr.v ? 'średnie' : 'brak w CV', edukacjaZ: (wyz.v ? wyz : sr).dowod || '',
    jezyki: Object.entries(JEZYKI).filter(([n]) => n !== 'polski').map(([n, re]) => { const p = jezykWCv(re, cv); return p && `${n}${p.naj ? ' ' + CEFR[p.naj] : ''}`; }).filter(Boolean),
    prawko: pj.v ? (pj.dowod.match(/kat\w*\.?\s*([A-E]\b(?:\s*[,i]\s*[A-E]\b)*)/) || [])[1] || 'tak' : '' };
}
