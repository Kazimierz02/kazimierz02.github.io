// node test/dane.test.mjs   (dane w testach są zmyślone)
import { znajdzDane } from '../dane.js';
import assert from 'node:assert';
const linia = (t, y = 0) => { let x = 0; return { words: t.split(' ').map(text => { const w = { text, x, y, w: text.length * 10, h: 20 }; x += w.w + 10; return w; }) }; };
const traf = (...t) => [...znajdzDane(t.map((s, i) => linia(s, i * 30)))].map(w => w.text).join(' ');
assert.equal(traf('PESEL: 88031412345'), '88031412345');
assert.equal(traf('numer 880314I2345 koniec'), '880314I2345');
assert.equal(traf('dzwoń 600 100 200 rano'), '600 100 200');
assert.equal(traf('pisz a.b@example.com teraz'), 'a.b@example.com');
assert.equal(traf('Spotkanie prowadzi Anna Przykładowa'), 'Anna Przykładowa');
assert.equal(traf('Imię i nazwisko', 'Zdzichu Bąbelek'), 'Zdzichu Bąbelek');
assert.equal(traf('Auto WX 12345'), 'WX 12345');
assert.equal(traf('Zarządzanie zespołem i budżetem projektu'), '');
assert.equal(traf('Rok 2024 i 15 sztuk po 300 zł'), '');
console.log('OK');
