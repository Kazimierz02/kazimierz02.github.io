// Składa raport końcowy ze scoringu. Same dane, bez DOM: ekran i PDF pokazują dokładnie to samo.
import { uzasadnij, porownaj, skille, fakty } from './dopasuj.js?v=14';
const lista = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' i ' + l.at(-1) : l[0] || '';
const kr = (t, n = 80) => t.length > n ? t.slice(0, n - 2).replace(/\s\S*$/, '') + '…' : t;
export const osob = n => `${n} ${n === 1 ? 'osoba' : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? 'osoby' : 'osób'}`;

/** O co zapytać przez telefon: jedno konkretne zadanie na każdy brak. */
export function pytania(u) {
  const out = [];
  for (const { o } of u.straty) for (const x of o.skladowe.filter(x => x.v < 1)) {
    if (o.albo && x.typ === 'slownik' && o.skladowe.some(y => y.typ === 'slownik' && y.v === 1)) continue;
    out.push(x.typ === 'jezyk' ? (x.v ? `Sprawdź ${x.pelna.split(' ')[0]} na żywo: ${x.uwaga}.` : `W CV nie ma języka: ${x.pelna.split(' ')[0]}. Zapytaj o poziom i sprawdź go w rozmowie.`)
      : x.typ === 'edukacja' ? (x.v ? 'Zapytaj, kiedy planowany jest koniec studiów.' : 'W CV nie ma studiów. Zapytaj o kursy i certyfikaty z tej dziedziny.')
      : x.typ === 'prawko' ? `Zapytaj o ${x.pelna.replace(/ (\w)$/, ' kat. $1')}.`
      : x.typ === 'lata' ? `Dopytaj o staż: ${x.uwaga}, oferta wymaga ${x.pelna.replace(' doświadczenia', '')}.`
      : x.typ === 'slowa' ? `Dopytaj o wymaganie: ${kr(o.w.tekst)}.` : `${x.nazwa}: w CV tego nie ma. Zapytaj, czy był z tym jakiś kontakt.`);
  }
  for (const t of u.rozmowa) out.push(`Poproś o przykład z pracy: ${kr(t)}.`);
  return [...new Set(out)].slice(0, 7).concat('Ustal dostępność, oczekiwania finansowe i formę współpracy.');
}
const PLAN = { tak: 'Dzwoń w pierwszej kolejności', czesc: 'Dzwoń w drugiej kolejności', nie: 'Lista rezerwowa' };

/** wyn: ranking(), oferta: { stanowisko, pola }, kontakty: czy pokazać imiona i telefony */
export function zestaw(wyn, { oferta = {}, kontakty = true, data = new Date() } = {}) {
  const n = wyn.length, os = wyn.map(r => {
    const k = kontakty ? r.k.kontakt || {} : {}, u = uzasadnij(r), s = skille(r.k.cv, r.oceny.map(o => o.w));
    return { nr: r.k.nr, m: 1 + wyn.filter(x => x.wynik > r.wynik).length, imie: k.imie || '', nazwa: k.imie || r.k.nazwa, tel: k.tel || '', telLink: k.telLink || '', mail: k.mail || '', wynik: r.wynik, werdykt: r.werdykt, plan: PLAN[r.werdykt.typ],
      musi: r.musi ? `${r.musiOk} z ${r.musi}` : '–', u, pytania: pytania(u), skille: s, fakty: fakty(r.k.cv), linia: r.linia, kategorie: r.kategorie.filter(c => c.n) };
  });
  for (const o of os) if (o.imie && os.some(x => x !== o && x.imie === o.imie)) o.nazwa = `${o.imie} (nr ${o.nr})`;  // dwie osoby o tym samym nazwisku
  const grupa = typ => os.filter(o => o.werdykt.typ === typ), imiona = l => lista(l.map(o => `${o.nazwa} (${o.wynik})`));
  const wymagania = (wyn[0]?.linia || []).map((o, i) => { const v = wyn.map(r => r.linia[i].v); return { tekst: o.w.tekst, rodzaj: o.w.rodzaj, v, pelne: v.filter(x => x >= 1).length }; });
  const nazwy = new Map(); os.forEach((o, i) => o.skille.forEach(s => { if (!nazwy.has(s.nazwa)) nazwy.set(s.nazwa, { nazwa: s.nazwa, zOferty: s.zOferty, ma: os.map(() => false) }); nazwy.get(s.nazwa).ma[i] = true; }));
  // gdy oferta pyta o coś, czego nikt nie ma, wiersz też musi być widoczny
  for (const o of wyn[0]?.linia || []) for (const x of o.skladowe) if (x.typ === 'slownik' && !nazwy.has(x.nazwa)) nazwy.set(x.nazwa, { nazwa: x.nazwa, zOferty: true, ma: os.map(() => false) });
  const umiej = [...nazwy.values()].map(s => ({ ...s, ile: s.ma.filter(Boolean).length })).sort((a, b) => b.zOferty - a.zOferty || b.ile - a.ile || a.nazwa.localeCompare(b.nazwa, 'pl'));
  const tak = grupa('tak'), czesc = grupa('czesc'), nie = grupa('nie'), lider = os.filter(o => o.m === 1), zd = [];
  if (n > 1) {
    zd.push(lider.length > 1 ? `Na czele jest remis: ${imiona(lider)}. O kolejności zdecyduje rozmowa.` : tak.length || czesc.length ? `Najwyższy score ma ${lider[0].nazwa}: ${lider[0].wynik} na 100, ${os[1].wynik === lider[0].wynik ? '' : `o ${lider[0].wynik - os[1].wynik} pkt więcej niż ${os[1].nazwa}.`}` : `Nikt w tej puli nie ma choćby połowy punktów. Najbliżej jest ${lider[0].nazwa} (${lider[0].wynik}).`);
  } else if (n) zd.push(`${os[0].nazwa}: ${os[0].wynik} na 100, ${os[0].werdykt.tekst.toLowerCase()}. ${os[0].u.wstep}`);
  if (n > 1 && tak.length) zd.push(`Na shortlistę: ${imiona(tak)}.`); if (n > 1 && czesc.length) zd.push(`Do domknięcia na callu: ${imiona(czesc)}.`); if (n > 1 && nie.length) zd.push(`Lista rezerwowa: ${imiona(nie)}.`);
  const trudne = [...wymagania].sort((a, b) => a.pelne - b.pelne || (a.rodzaj === 'mile') - (b.rodzaj === 'mile'))[0];
  if (n > 1 && trudne && trudne.pelne < n) zd.push(`Najtrudniejsze wymaganie w tej puli: „${kr(trudne.tekst, 110)}”. ${trudne.pelne ? `Osoby, które spełniają je w całości: ${trudne.pelne} z ${n}` : 'Nikt nie spełnia go w całości'}.`);
  return { data: data.toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }), plik: `raport-rekrutacja-${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}.pdf`,
    stanowisko: oferta.stanowisko || '', pola: oferta.pola || [], kontakty, n, srednia: n ? Math.round(os.reduce((a, o) => a + o.wynik, 0) / n) : 0, ile: { tak: tak.length, czesc: czesc.length, nie: nie.length }, wnioski: zd, osoby: os, wymagania, umiej,
    wyjatkowe: n > 1 ? os.map(o => ({ o, l: umiej.filter(s => s.ile === 1 && s.ma[os.indexOf(o)]).map(s => s.nazwa) })).filter(x => x.l.length) : [],
    kategorie: n > 1 ? os[0].kategorie.map((c, i) => ({ nazwa: c.nazwa, v: os.map(o => o.kategorie[i].wynik) })) : [],
    roznice: wyn.slice(1).map((r, i) => { const p = porownaj(wyn[i], r); return { a: os[i], b: os[i + 1], pkt: wyn[i].wynik - r.wynik, atutyA: p.atutyA, atutyB: p.atutyB, obaBrak: p.obaBrak }; }) };
}
