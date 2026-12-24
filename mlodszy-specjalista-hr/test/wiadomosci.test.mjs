import assert from 'node:assert/strict';
import { przygotuj, wymagania, ranking, uzasadnij } from '../dopasuj.js?v=16';
import { wiadomosc, domyslna, RODZAJE } from '../wiadomosci.js';
import { OGLOSZENIE, CV } from '../przyklad.js';
const wyn = ranking(wymagania(OGLOSZENIE), CV.map((t, i) => ({ nr: i + 1, cv: przygotuj(t.split('\n')) }))), oferta = { stanowisko: 'Tester (k/m)', pola: [['Firma', 'Firma Zmyślona']] };
for (const r of wyn) for (const [rodzaj] of RODZAJE) { const m = wiadomosc(rodzaj, { u: uzasadnij(r), atuty: ['Excel'], oferta }); assert.ok(m.temat.endsWith(': Tester')); assert.ok(m.tresc.startsWith('Dzień dobry,')); assert.ok(m.tresc.includes('Firma Zmyślona')); assert.ok(!/undefined|null|NaN/.test(m.tresc), m.tresc); }
assert.equal(domyslna('nie'), 'odmowa'); assert.ok(!wiadomosc('odmowa', { u: uzasadnij(wyn.at(-1)), oferta }).tresc.includes('Excel'));
console.log('OK');
