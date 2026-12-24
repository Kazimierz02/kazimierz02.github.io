import assert from 'node:assert/strict';
import { przygotuj, wymagania, ranking, skille } from '../dopasuj.js?v=16';
import { zestaw } from '../zestawienie.js';
import { znajdzKontakt } from '../kontakt.js';
import { znajdzDane } from '../../zamazywarka/dane.js';
import { OGLOSZENIE, CV } from '../przyklad.js';
const naLinie = t => t.split('\n').filter(x => x.trim()).map((x, j) => ({ words: x.trim().split(/\s+/).map((text, q) => ({ text, x: q * 60, y: j * 20, w: 50, h: j ? 12 : 16 })) }));
const kontakt = t => { const l = naLinie(t); return znajdzKontakt(l, znajdzDane(l, { cv: true })); };
// kontakt
let k = kontakt('Jan KOWALSKI, tel. +48 600-700-800 jan@example.com'); assert.deepEqual([k.imie, k.tel, k.telLink, k.mail], ['Jan Kowalski', '600 700 800', '+48600700800', 'jan@example.com']);
k = kontakt('Anna Nowak\nREGON 123456789\nkom. 600 100 200'); assert.equal(k.tel, '600 100 200');
k = kontakt('Anna Nowak\nNIP 123-456-78-90\nPraca 2019 - 2024'); assert.equal(k.tel, '');
// cały raport
const kand = CV.map((t, i) => { const l = naLinie(t), traf = znajdzDane(l, { cv: true }); return { nr: i + 1, nazwa: 'Kandydat ' + (i + 1), kontakt: znajdzKontakt(l, traf), cv: przygotuj(l.map(x => x.words.filter(w => !traf.has(w)).map(w => w.text).join(' '))) }; });
const wyn = ranking(wymagania(OGLOSZENIE), kand), d = zestaw(wyn, { data: new Date(2026, 11, 24) });
assert.equal(d.n, 5); assert.equal(d.osoby[0].imie, 'Zofia Wymyślna'); assert.equal(d.osoby[0].telLink, '+48600100200'); assert.equal(d.plik, 'raport-rekrutacja-2026-12-24.pdf');
assert.ok(d.osoby.every((o, i) => o.wynik === wyn[i].wynik && o.pytania.length)); assert.equal(d.roznice.length, 4); assert.ok(d.umiej.find(s => s.nazwa === 'Excel').zOferty);
// bez zgody na kontakty nic osobowego nie trafia do raportu
const a = JSON.stringify(zestaw(wyn, { kontakty: false })); for (const x of ['Zofia', 'Wymyślna', '600 100', '600100', 'example.com']) assert.ok(!a.includes(x), x);
// nazwa firmy to nie skill
assert.ok(!skille(przygotuj(['Transport Zmyślony sp. z o.o.', 'Hurtownia SAP'])).length);
console.log('OK');
