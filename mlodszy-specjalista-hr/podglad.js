// Mini podgląd oferty: własna kartka z najważniejszymi rzeczami. Ta sama kartka towarzyszy wczytywaniu CV i wynikom.
const el = (tag, wl = {}, ...dz) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(wl)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...dz.flat(Infinity).filter(d => d != null)); return e; };
const portal = a => { try { return new URL(a).hostname.replace(/^www\./, ''); } catch { return ''; } };

/** p: podsumuj(), wym: lista wymagań, pokrycie: Map tekst -> [ile, z ilu], adres: link do oryginału */
export function rysujOferte(p, wym, { pokrycie = null, adres = '', otwarta = false } = {}) {
  const pole = Object.fromEntries(p.pola), firma = pole.Firma || '', inicjaly = (firma || p.stanowisko || 'O').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase(), z = portal(adres);
  const wiersz = w => { const c = pokrycie?.get(w.tekst); return el('li', { className: w.rodzaj }, el('span', { textContent: w.tekst }), c ? el('b', { textContent: `${c[0]} z ${c[1]}`, title: 'Tyle osób spełnia to w całości' }) : null); };
  const grupa = (t, l) => l.length ? el('div', {}, el('h4', { textContent: t }), el('ul', { className: 'mini-wym' }, l.map(wiersz))) : null, zwykla = (t, l) => l?.length ? el('div', {}, el('h4', { textContent: t }), el('ul', { className: 'mini-lista' }, l.map(x => el('li', { textContent: x })))) : null;
  const akt = wym.filter(w => w.tekst.trim());
  return el('details', { className: 'mini', open: otwarta },
    el('summary', {}, el('span', { className: 'mini-logo', 'aria-hidden': 'true', textContent: inicjaly }), el('span', { className: 'mini-tyt' }, el('strong', { textContent: p.stanowisko || 'Oferta' }), firma ? el('span', { textContent: firma }) : null), el('span', { className: 'mini-strz', 'aria-hidden': 'true' })),
    el('div', { className: 'mini-tresc' },
      el('ul', { className: 'mini-fakty' }, p.pola.filter(([k]) => k !== 'Firma').map(([k, v]) => el('li', {}, el('span', { textContent: k }), el('b', { textContent: v })))),
      grupa('Must have', akt.filter(w => w.rodzaj === 'musi')), grupa('Nice to have', akt.filter(w => w.rodzaj === 'mile')),
      zwykla('Obowiązki', p.zadaniaPelne), zwykla('Firma oferuje', p.ofertaPelna),
      z ? el('a', { href: adres, target: '_blank', rel: 'noopener noreferrer', textContent: `Otwórz oryginał na ${z}` }) : null));
}
