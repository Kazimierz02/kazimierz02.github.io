// zapis na hasło, kalendarz, kontrola oferty, wagi i Excel (dane zmyślone)
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { zaszyfruj, odszyfruj, czyZapis, BladZapisu } from '../zapis.js';
import { ics, propozycja } from '../rozmowy.js';
import { sprawdzOferte } from '../kontrola.js';
import { wymagania, ranking, przygotuj, uzasadnij } from '../dopasuj.js?v=18';
import { podsumuj } from '../ogloszenie.js';
import { zestaw } from '../zestawienie.js';
import { excel } from '../excel.js';
import { unzipSync, strFromU8 } from '../vendor/fflate.js';
// zapis
const stan = { wersja: 1, notatka: 'Zażółć gęślą jaźń, tel. 600 100 200' }, plik = new Blob([new Uint8Array([1, 2, 3])]), b = await zaszyfruj(stan, [plik, new Blob([])], 'długie hasło', 2000);
assert.ok(czyZapis(b)); assert.ok(!Buffer.from(b).toString('latin1').includes('600 100')); const z = await odszyfruj(b, 'długie hasło'); assert.deepEqual(z.stan, stan); assert.deepEqual([...z.pliki[0]], [1, 2, 3]); assert.equal(z.pliki[1].length, 0);
await assert.rejects(odszyfruj(b, 'inne hasło'), BladZapisu); const zly = b.slice(); zly[60] ^= 1; await assert.rejects(odszyfruj(zly, 'długie hasło'), BladZapisu); const g = b.slice(); g[9] ^= 255; await assert.rejects(odszyfruj(g, 'długie hasło'), BladZapisu); await assert.rejects(odszyfruj(new Uint8Array(100), 'x'), BladZapisu);
assert.notDeepEqual(await zaszyfruj(stan, [], 'długie hasło', 2000), await zaszyfruj(stan, [], 'długie hasło', 2000));
// kalendarz
const k = ics({ start: '2026-12-28T10:00', min: 30, tytul: 'Rozmowa: Jan, Kowalski; test', opis: 'Zażółć gęślą jaźń '.repeat(12) + '\nDruga linia', uid: 'a', teraz: new Date(0) });
assert.ok(k.split('\r\n').every(l => Buffer.byteLength(l) <= 75)); assert.ok(k.includes('SUMMARY:Rozmowa: Jan\\, Kowalski\\; test')); assert.ok(k.replace(/\r\n /g, '').includes('jaźń \\nDruga linia')); const d1 = new Date('2026-12-28T10:00').toISOString().replace(/[-:]|\.\d{3}/g, ''); assert.ok(k.includes('DTSTART:' + d1)); assert.equal(propozycja(new Date(2026, 11, 25, 12)), '2026-12-28T10:00');
// kontrola oferty
const kon = t => sprawdzOferte({ tekst: t, oferta: podsumuj({ tekst: t }), wym: wymagania(t) }).map(x => x.tytul);
const zla = kon('Specjalista ds. sprzedaży\nNasze wymagania:\n- osoba w wieku do 30 lat\n- doświadczenie w sprzedaży\n- język angielski\nOferujemy:\n- pracę w młodym, dynamicznym zespole'); for (const t of ['Brak stawki', 'Nazwa stanowiska w jednej formie', 'Może brzmieć dyskryminująco', 'Młody zespół', 'Język bez poziomu', 'Doświadczenie bez liczby lat', 'Brakuje podstawowych informacji']) assert.ok(zla.includes(t), t + ' ' + zla);
const dobra = 'Specjalista/Specjalistka ds. sprzedaży\nMiejsce pracy: Warszawa\nPraca hybrydowa, umowa o pracę, 7000 - 9000 zł brutto\nZadania:\n- obsługa klientów\nWymagania:\n- min. 2 lata doświadczenia w sprzedaży\n- język angielski min. B2\nMile widziane:\n- Excel\nOferujemy:\n- prywatną opiekę\nZatrudniamy bez względu na wiek, płeć i niepełnosprawność'; assert.deepEqual(kon(dobra), []);
assert.ok(!kon('Senior Accountant (m/k/d)\n' + dobra.split('\n').slice(1).join('\n')).includes('Nazwa stanowiska w jednej formie'));
assert.ok(!kon(dobra + '\n- faktury i inne obciążenia, obsługa obciążeń').includes('Może brzmieć dyskryminująco')); assert.ok(kon(dobra + '\n- osoba nie może być w ciąży').includes('Może brzmieć dyskryminująco'));
// wagi: suma strat dalej zgadza się z wynikiem, a waga zmienia kolejność
const w = wymagania('Wymagania:\n- Excel\n- język angielski B2'), os = [{ nr: 1, nazwa: 'Kandydat 1', cv: przygotuj(['Excel']) }, { nr: 2, nazwa: 'Kandydat 2', cv: przygotuj(['Angielski C1']) }]; assert.deepEqual(ranking(w, os).map(r => r.wynik), [50, 50]);
w[1].waga = 5; const r = ranking(w, os); assert.equal(r[0].k.nr, 2); assert.equal(r[0].wynik, 63); for (const x of r) assert.equal(100 - uzasadnij(x).straty.reduce((a, s) => a + s.pkt, 0), x.wynik);
// raport i Excel
os[1].rozmowa = { status: 'umowiona', ocena: 4, notatka: 'Pani Zofia <b>ok</b> & =1+1', termin: '2026-12-28T10:00', min: 20 }; os[1].kontakt = { imie: 'Zofia Wymyślna', tel: '600 100 200', telLink: '+48600100200', mail: '' };
const d = zestaw(r, {}); assert.ok(d.wlasneWagi); assert.equal(d.osoby[0].rozmowa.status, 'Rozmowa umówiona'); const ukr = JSON.stringify(zestaw(r, { kontakty: false })); assert.ok(!/Zofia|600 100|28 grudnia/.test(ukr));
const x = excel(d), a = unzipSync(x), ark = strFromU8(a['xl/worksheets/sheet1.xml']); assert.ok(ark.includes('Pani Zofia &lt;b&gt;ok&lt;/b&gt; &amp; =1+1')); assert.ok(strFromU8(a['xl/worksheets/sheet2.xml']).includes('SUMPRODUCT')); assert.ok(!strFromU8(unzipSync(excel(zestaw(r, { kontakty: false })))['xl/worksheets/sheet1.xml']).includes('Zofia'));
if (process.argv[2]) writeFileSync(process.argv[2], x);
console.log('OK');
