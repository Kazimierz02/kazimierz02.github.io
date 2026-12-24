// Drobne pomocniki do budowania ekranu. Tekst zawsze trafia przez textContent, nigdy jako HTML.
export const el = (tag, wl = {}, ...dz) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(wl)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...dz.flat(Infinity).filter(d => d != null)); return e; };
export const kr = (t, n = 80) => t.length > n ? t.slice(0, n - 2).replace(/\s\S*$/, '') + '…' : t;
export const bezPlci = t => (t || '').replace(/\s*\((?:[kmfdx]\s*\/\s*)+[kmfdx]\)/i, '');
