// Zapis całej rekrutacji do jednego pliku na hasło: AES-GCM 256, klucz z hasła przez PBKDF2 (SHA-256, 600 000 powtórzeń).
// Wszystko dzieje się w przeglądarce. Bez hasła pliku nie da się otworzyć, także przez autora strony.
const ZNAK = 'HRZAPIS1', POWTORZEN = 600000, enc = new TextEncoder(), dec = new TextDecoder();
export const MIN_HASLO = 8, KONCOWKA = '.zapis';
export class BladZapisu extends Error {}
const klucz = async (haslo, sol, iterations) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sol, iterations }, await crypto.subtle.importKey('raw', enc.encode(haslo.normalize('NFC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);

/** stan: zwykły obiekt, pliki: [Blob] -> Uint8Array */
export async function zaszyfruj(stan, pliki, haslo, powtorzen = POWTORZEN) {
  const bajty = await Promise.all(pliki.map(async p => new Uint8Array(await p.arrayBuffer()))), opis = enc.encode(JSON.stringify({ stan, pliki: bajty.map(b => b.length) }));
  const jawne = new Uint8Array(4 + opis.length + bajty.reduce((a, b) => a + b.length, 0)); new DataView(jawne.buffer).setUint32(0, opis.length); jawne.set(opis, 4);
  let p = 4 + opis.length; for (const b of bajty) { jawne.set(b, p); p += b.length; }
  const glowa = new Uint8Array(40); glowa.set(enc.encode(ZNAK)); new DataView(glowa.buffer).setUint32(8, powtorzen); crypto.getRandomValues(glowa.subarray(12, 40));
  const sol = glowa.slice(12, 28), iv = glowa.slice(28, 40), szyfr = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: glowa }, await klucz(haslo, sol, powtorzen), jawne));
  const wynik = new Uint8Array(40 + szyfr.length); wynik.set(glowa); wynik.set(szyfr, 40); return wynik;
}
export const czyZapis = b => b.length > 60 && dec.decode(b.subarray(0, 8)) === ZNAK;
/** -> { stan, pliki: [Uint8Array] } */
export async function odszyfruj(b, haslo) {
  if (!czyZapis(b)) throw new BladZapisu(`To nie jest zapis rekrutacji. Wybierz plik z końcówką ${KONCOWKA}.`);
  const glowa = b.slice(0, 40), n = new DataView(glowa.buffer).getUint32(8); if (n < 1000 || n > 5e6) throw new BladZapisu('Ten plik jest uszkodzony.');
  let j; try { j = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: glowa.slice(28, 40), additionalData: glowa }, await klucz(haslo, glowa.slice(12, 28), n), b.subarray(40))); }
  catch { throw new BladZapisu('Złe hasło albo uszkodzony plik. Wpisz hasło jeszcze raz.'); }
  const dl = new DataView(j.buffer).getUint32(0), { stan, pliki } = JSON.parse(dec.decode(j.subarray(4, 4 + dl))); let p = 4 + dl;
  if (stan.wersja !== 1) throw new BladZapisu('Ten zapis pochodzi z nowszej wersji strony. Odśwież stronę i spróbuj ponownie.');
  return { stan, pliki: pliki.map(n => j.slice(p, p += n)) };
}
