// Czat o kandydatach. Bez AI: rozpoznaje kilka rodzajów pytań i odpowiada tylko z tego, co jest w CV i w scoringu.
import { fold } from '../zamazywarka/dane.js';
import { ocen, rozloz, uzasadnij, porownaj } from './dopasuj.js?v=14';

const lista = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' i ' + l.at(-1) : l[0] || '', bk = t => t.length > 90 ? t.slice(0, 88) + '…' : t;
const lat = x => { const n = Math.round(x * 10) / 10; return `ok. ${String(n).replace('.', ',')} ${n === 1 ? 'rok' : n % 1 ? 'roku' : n > 1 && n < 5 ? 'lata' : 'lat'}`; };
const POMOC = ['Kto ma najlepszy fit?', 'Porównaj 1 i 2', 'Dlaczego 2 odpada?', 'Kto zna Excela?', 'Kto ma najdłuższy staż?', 'O co dopytać kandydata 1?'];
const CECHY = /\bwiek|ile ma lat|\bstarsz|\bmlodsz(?!y specj|a specj)|\bplec|kobiet|mezczyzn|dzieci|ciaz|malzen|\bzona\b|\bmaz\b|mezat|narodowos|wyznani|religi|zdjeci|wyglad|ladn|przystojn/;
const SLOWA_PYTAN = /^(?:kto|ktory|ktora|ktorzy|czy|ma|maja|zna|znaja|umie|mial|pracowal\w*|kandydat\w*|jest|sa|byl|byla|w|z|na|do|o|i|a|ze|po|jaki\w*|jest|tu|tam|cos|moze|mi|pokaz|znajdz|szukaj|osob\w*|doswiadczeni\w*|znajomosc|mowi|zrobil|robil)$/;

/** -> { tekst, punkty?: [], porownaj?: [nr, nr], pokaz?: nr } ; kontekst.nr = ostatnio omawiany kandydat */
export function odpowiedz(pytanie, wyn, kontekst = {}) {
  const f = fold(pytanie.trim()), jest = nr => wyn.find(r => r.k.nr === nr);
  const nry = [...new Set([...f.matchAll(/(?<!top[ -]?|\d)(\d{1,2})(?!\d|\s*(?:lat|rok|cv\b|pkt|punkt|najleps|osob|kandydat[oó]w))/g)].map(m => +m[1]))], znane = nry.filter(jest), obce = nry.filter(n => !jest(n));
  const wymien = l => l.map(r => `${r.k.nazwa}: ${r.wynik} pkt, ${r.werdykt.tekst.toLowerCase()}`);
  if (!f) return { tekst: 'Napisz pytanie, na przykład:', punkty: POMOC };
  if (CECHY.test(f)) return { tekst: 'Tego nie biorę pod uwagę. Wiek, płeć, wygląd czy sytuacja rodzinna nie mogą decydować w rekrutacji. Zapytaj o skille, staż albo wymagania z oferty.' };
  if (obce.length && !znane.length && /kandydat|porown|dlacz|czemu|\bvs\b/.test(f)) return { tekst: `Nie mam kandydata ${obce[0]}. Na liście są numery: ${wyn.map(r => r.k.nr).sort((a, b) => a - b).join(', ')}.` };

  // porównanie
  if (znane.length > 1 || /porown|\bvs\b|versus|zestaw|head to head/.test(f)) {
    let para = znane.slice(0, 2); if (para.length === 1) para.push((wyn.find(r => r.k.nr !== para[0]) || {}).k?.nr); if (!para.length) para = wyn.slice(0, 2).map(r => r.k.nr);
    const [a, b] = para.map(jest); if (!b) return { tekst: 'Do porównania potrzebuję co najmniej dwóch CV.' };
    const p = porownaj(a, b); kontekst.nr = (a.wynik >= b.wynik ? a : b).k.nr;
    return { tekst: p.tekst + (znane.length > 2 ? ' Porównuję po dwie osoby, więc wziąłem dwie pierwsze.' : ''), punkty: [`Przewaga ${a.k.nr}: ${p.atutyA.length ? lista(p.atutyA) : 'brak'}`, `Przewaga ${b.k.nr}: ${p.atutyB.length ? lista(p.atutyB) : 'brak'}`, ...(p.obaBrak.length ? [`Oboje mają gap: ${lista(p.obaBrak)}`] : [])], porownaj: para };
  }
  const r = jest(znane[0]) || (/\b(?:on|ona|jego|jej|niego|niej|ten|ta|tego|tej)\b/.test(f) ? jest(kontekst.nr) : null);
  if (r) kontekst.nr = r.k.nr;

  // pytania na rozmowę, braki, atuty
  if (/dopyt|zapyta|pytani|na rozmow|na call|interview/.test(f)) {
    const kto = r || wyn[0], u = uzasadnij(kto); kontekst.nr = kto.k.nr;
    return { tekst: `Do domknięcia na callu, ${kto.k.nazwa}:`, punkty: [...u.straty.slice(0, 5).map(x => `${x.o.w.tekst}: czy jest coś, czego nie ma w CV?`), ...u.rozmowa.map(t => `${t}: poproś o konkretny przykład.`)].slice(0, 7).concat(u.straty.length || u.rozmowa.length ? [] : ['CV pokrywa wszystkie wymagania. Zapytaj o motywację i oczekiwania.']), pokaz: kto.k.nr };
  }
  if (/dlacz|czemu|odpad|brak|slab|minus|gap|nie dowoz|nie pasuj|red flag/.test(f) && (r || !/^kto|ktor/.test(f))) {
    const kto = r || wyn.at(-1), u = uzasadnij(kto); kontekst.nr = kto.k.nr;
    return { tekst: `${kto.k.nazwa}, ${kto.wynik} pkt. ${u.straty.length ? 'Tu nie dowozi:' : 'Nie widzę gapów, wszystkie wymagania są w CV.'}`, punkty: u.straty.slice(0, 6).map(x => `−${x.pkt} pkt, ${x.o.w.tekst}: ${x.dlaczego}`), pokaz: kto.k.nr };
  }
  if (r && /mocn|atut|plus|zalet|dobr|dowoz|pasuj/.test(f)) { const u = uzasadnij(r); return { tekst: `${r.k.nazwa}, ${r.wynik} pkt. ${u.plusy.length ? 'Tu dowozi:' : 'Żadne wymaganie nie jest spełnione w całości.'}`, punkty: u.plusy.slice(0, 6).map(o => o.w.tekst), pokaz: r.k.nr }; }

  // staż
  if (/staz|najdluz|najwiecej doswiadcz|ile lat|ile .*doswiadcz|seniorit/.test(f)) {
    if (r) return { tekst: r.k.cv.lata ? `${r.k.nazwa}: ${lat(r.k.cv.lata)} stażu, licząc wszystkie prace z dat w CV.` : `${r.k.nazwa}: w CV nie ma czytelnych dat pracy, więc nie policzę stażu.` };
    const l = [...wyn].filter(x => x.k.cv.lata).sort((a, b) => b.k.cv.lata - a.k.cv.lata), bez = wyn.filter(x => !x.k.cv.lata);
    return { tekst: l.length ? 'Staż ze wszystkich prac, od najdłuższego:' : 'W żadnym CV nie ma czytelnych dat pracy.', punkty: [...l.map(x => `${x.k.nazwa}: ${lat(x.k.cv.lata)}`), ...(bez.length && l.length ? [`Bez czytelnych dat: ${lista(bez.map(x => x.k.nazwa))}`] : [])] };
  }

  // kto zna / kto ma ...
  const z = rozloz(pytanie), konkret = z.el.filter(e => e.typ !== 'slowa');
  if (konkret.length && !z.miekkie) {
    const co = lista(konkret.map(e => e.nazwa)), oc = (r ? [r] : wyn).map(x => ({ x, o: ocen({ tekst: pytanie }, x.k.cv) })), tak = oc.filter(y => y.o.v >= 1), czesc = oc.filter(y => y.o.v > 0 && y.o.v < 1);
    const wiersz = y => `${y.x.k.nazwa}${y.o.dowody[0] ? `: „${bk(y.o.dowody[0])}”` : ''}${y.o.v < 1 && y.o.uwagi[0] ? ` (${y.o.uwagi[0]})` : ''}`;
    if (r) return { tekst: tak.length ? `Tak, ${r.k.nazwa} ma to w CV: ${co}.` : czesc.length ? `Częściowo: ${co}.` : `W CV nie widzę: ${co}. Warto dopytać.`, punkty: [...tak, ...czesc].filter(y => y.o.dowody[0]).map(wiersz) };
    return { tekst: tak.length || czesc.length ? `${co}, oto co widzę w CV:` : `Nikt nie ma tego w CV: ${co}.`, punkty: [...tak.map(wiersz), ...czesc.map(y => 'Częściowo, ' + wiersz(y))] };
  }

  // ranking
  if (/najleps|najmocn|top|shortlist|ranking|kolejnosc|kogo|wybra|polec|rekomend|fit|scoring|wygryw|podsum/.test(f)) {
    if (r) return { tekst: `${r.k.nazwa}: ${r.wynik} pkt, ${r.werdykt.tekst.toLowerCase()}. ${uzasadnij(r).wstep}`, pokaz: r.k.nr };
    const n = +(f.match(/top[ -]?(\d)/) || [])[1] || 3, maks = wyn[0].wynik, na = wyn.filter(x => x.wynik === maks); kontekst.nr = wyn[0].k.nr;
    return { tekst: na.length > 1 ? `Ex aequo na czele: ${lista(na.map(x => x.k.nazwa))}, po ${maks} pkt.` : `Top pick to ${wyn[0].k.nazwa}, ${maks} pkt.`, punkty: wymien(wyn.slice(0, n)) };
  }
  if (/najslab|najgorsz|ostatni/.test(f)) { const o = wyn.at(-1); kontekst.nr = o.k.nr; return { tekst: `Najniższy score ma ${o.k.nazwa}, ${o.wynik} pkt. ${uzasadnij(o).wstep}`, pokaz: o.k.nr }; }
  if (r && f.split(/\s+/).length < 5) return { tekst: `${r.k.nazwa}: ${r.wynik} pkt, ${r.werdykt.tekst.toLowerCase()}. ${uzasadnij(r).wstep}`, pokaz: r.k.nr };

  // ostatnia szansa: szukamy słów z pytania wprost w CV
  const slowa = (f.match(/[a-z0-9+#.]{3,}/g) || []).map(x => x.replace(/\.+$/, '')).filter(x => !SLOWA_PYTAN.test(x)).slice(0, 4);
  if (slowa.length && slowa.length < 4) {
    const wz = slowa.map(x => x.length > 5 ? x.slice(0, -2) : x), traf = (r ? [r] : wyn).map(x => ({ x, l: x.k.cv.linie.find(l => wz.every(w => l.z.includes(w))) })).filter(y => y.l);
    if (traf.length) return { tekst: `Szukałem w CV słów „${slowa.join(' ')}”:`, punkty: traf.map(y => `${y.x.k.nazwa}: „${bk(y.l.t)}”`) };
    if (/^kto|^ktor|^czy/.test(f)) return { tekst: `W żadnym CV nie ma słów „${slowa.join(' ')}”. Spróbuj innego określenia.` };
  }
  return { tekst: 'Tego pytania nie łapię. Umiem odpowiedzieć na przykład na takie:', punkty: POMOC };
}
