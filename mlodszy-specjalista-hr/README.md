# Młodszy specjalista HR (Filtr CV)

Adres: https://kazimierz02.github.io/mlodszy-specjalista-hr/. Stary adres `/filtr-cv/` przekierowuje tutaj. Imię do powitania dopisz na końcu linku, np. `#Natalia` (`powitanie.js`): ta część adresu nie jest wysyłana na serwer. Animację wejścia rysuje `wejscie.js` w takt muzyki (110 uderzeń na minutę).

Muzyka na wejściu: „Downtown Destruction”, Ragnar Random, z [Rock Music Pack](https://opengameart.org/content/rock-music-pack), licencja CC0 (wolno używać i przerabiać bez zgody). Fragment z dodanymi odgłosami drzwi i lamp.

Pomocnik dla HR: porównuje CV z wymaganiami ogłoszenia, układa je według dopasowania i zamazuje dane kandydatów. Działa w całości w przeglądarce, bez serwera i bez wysyłania plików.

1. Wczytaj ofertę: link, treść, plik albo zdjęcie. Strona wypisze wymagania i podzieli je na must have i nice to have.
2. Wrzuć do 10 CV: PDF, DOCX, TXT, zdjęcie lub skan. Na podglądzie widać, jak dane zamazują się po kolei.
3. Scoring kandydatów od 0 do 100, z miejscami i top pickiem.
4. Head to head: dwoje kandydatów obok siebie, na wykresie liniowym i w tabeli.
5. Czat o kandydatach (`czat.js`): porównania, gapy, staż, „kto zna Excela”, pytania na call. Działa bez AI, rozpoznaje kilka rodzajów pytań i odpowiada tylko z CV i scoringu.
6. Feedback do każdego CV: skąd ten score (straty zawsze sumują się do wyniku), gdzie kandydat nie dowozi i dlaczego, gdzie dowozi. Każde wymaganie ma wykres liniowy.

7. Wiadomości do kandydatów (`wiadomosci.js`): zaproszenie, prośba o uzupełnienie albo odmowa, gotowe do poprawienia i skopiowania. Strona sama nic nie wysyła.
8. Raport końcowy (`zestawienie.js`, `raport.js`, `raport-pdf.js`): rekomendacja, lista telefonów, macierz wymagań i umiejętności, wykresy, różnice między miejscami, karta każdej osoby i pytania na call. PDF powstaje w przeglądarce. Imiona i telefony (`kontakt.js`) można wyłączyć jednym polem.

9. Rozmowy (`rozmowy.js`): przy każdej osobie status, ocena 1–5, notatka i termin. Termin zapisuje się jako plik `.ics` do kalendarza.
10. Suwaki ważności: waga każdego wymagania od 1 do 5, scoring przelicza się na żywo. Domyślnie must have 3, nice to have 1.
11. Zapis rekrutacji (`zapis.js`): jeden plik `.zapis` z ofertą, CV, wynikami i notatkami, szyfrowany hasłem (AES-GCM 256, PBKDF2 600 000 powtórzeń). Hasła nie da się odzyskać.
12. Ekran dla hiring managera (`menedzer.js`): trzy najlepsze osoby bez imion, telefonów i cytatów z CV.
13. Tabela do Excela (`excel.js`): trzy arkusze, score liczy formuła z wag.
14. Kontrola oferty (`kontrola.js`): brak stawki, nazwa stanowiska w jednej formie, sformułowania, które mogą dyskryminować, brakujące informacje. Podpowiedzi, nie porada prawna (art. 18(3ca) i 22(1) Kodeksu pracy).
15. Finał (`final.js`): po wybraniu osoby wraca scena z biura.

Ikona na telefonie: `aplikacja.webmanifest` i `ikona-*.png`. W manifeście celowo nie ma `start_url`, dzięki temu ikona pamięta adres z imieniem.

Drugie wejście: `../biuro/#Natalia`. To osobna strona z oficjalnym odtwarzaczem YouTube na dużym ekranie, światła idą za czasem piosenki. Łączy się z YouTube, dlatego nie ma na niej CV, a do porównywarki prowadzi zwykły link (`?z=biuro` pomija powitanie). Nagrań chronionych prawem autorskim nie dodawaj do repo.

**Bezpieczeństwo:** CV nie opuszczają przeglądarki, a CSP w `index.html` blokuje połączenia z innymi serwerami. Do Jina Reader idzie tylko adres oferty, z odizolowanej ramki `pobierz.html`. Nigdy nie dodawaj do repo prawdziwych CV ani raportów: jest publiczne, a historia zostaje.

**Podgląd oferty** (`podglad.js`): kartka z najważniejszymi rzeczami z ogłoszenia, widoczna przy ofercie, podczas czytania CV i nad scoringiem. Po ocenie pokazuje przy wymaganiach, ile osób je spełnia.

**Jak liczy:** szuka słów i ich synonimów (`dopasuj.js`), poziomu języka, wykształcenia, prawa jazdy i lat pracy z dat. Konieczne wymaganie waży 3, mile widziane 1, chyba że ktoś zmieni to suwakiem. Cechy miękkie nie wpływają na wynik. Wymagania dotyczące wieku, płci itp. są pomijane.

**Ograniczenia:** nie rozumie sensu tekstu, tylko szuka słów, więc może pominąć dobrego kandydata, który opisał doświadczenie inaczej. Staż to suma wszystkich prac, nie tylko tych w branży. Decyzję podejmuje człowiek.

**Link do ogłoszenia:** strona na GitHub Pages nie może sama otworzyć innej witryny, więc robi to [Jina Reader](https://jina.ai/reader). Dostaje tylko adres ogłoszenia, z odizolowanej ramki `pobierz.html`, która nie ma dostępu do CV. Bez klucza jest limit zapytań na minutę, a część portali blokuje odczyt. Wtedy trzeba wkleić treść.

Zamazywanie pochodzi z [Zamazywarki](../zamazywarka/). Testy: `node test/dopasuj.test.mjs`, `node test/czat.test.mjs`, `node test/raport.test.mjs`, `node test/wiadomosci.test.mjs` i `node test/dodatki.test.mjs`. Uruchom lokalnie z głównego folderu repo: `python3 -m http.server`.

Biblioteki: [pdf.js](https://github.com/mozilla/pdf.js) (Apache 2.0), [fflate](https://github.com/101arrowz/fflate) (MIT). Kroje: Bricolage Grotesque i Figtree (OFL), w `fonty/`. Licencje w `vendor/` i `fonty/`.

Po zmianie plików `.js` podbij numer `?v=` w importach i w `index.html`, żeby przeglądarki nie mieszały wersji.
