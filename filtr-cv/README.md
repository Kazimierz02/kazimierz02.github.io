# Filtr CV

Pomocnik dla HR: porównuje CV z wymaganiami ogłoszenia, układa je według dopasowania i zamazuje dane kandydatów. Działa w całości w przeglądarce, bez serwera i bez wysyłania plików.

1. Wczytaj ofertę: link, treść, plik albo zdjęcie. Strona wypisze wymagania i podzieli je na konieczne i mile widziane.
2. Wrzuć CV: PDF, DOCX, TXT, zdjęcie lub skan. Na podglądzie widać, jak dane zamazują się po kolei.
3. Przeczytaj raport: ocena, skąd się wzięła (od 100 punktów w dół, straty zawsze sumują się do wyniku), gdzie kandydat się nie sprawdza i dlaczego, gdzie się sprawdza. Każde wymaganie ma wykres liniowy.
4. Przy kilku CV wybierz kandydata na pasku nad raportem.

**Jak liczy:** szuka słów i ich synonimów (`dopasuj.js`), poziomu języka, wykształcenia, prawa jazdy i lat pracy z dat. Konieczne wymaganie waży 3, mile widziane 1. Cechy miękkie nie wpływają na wynik. Wymagania dotyczące wieku, płci itp. są pomijane.

**Ograniczenia:** nie rozumie sensu tekstu, tylko szuka słów, więc może pominąć dobrego kandydata, który opisał doświadczenie inaczej. Staż to suma wszystkich prac, nie tylko tych w branży. Decyzję podejmuje człowiek.

**Link do ogłoszenia:** strona na GitHub Pages nie może sama otworzyć innej witryny, więc robi to [Jina Reader](https://jina.ai/reader). Dostaje tylko adres ogłoszenia, z odizolowanej ramki `pobierz.html`, która nie ma dostępu do CV. Bez klucza jest limit zapytań na minutę, a część portali blokuje odczyt. Wtedy trzeba wkleić treść.

Zamazywanie pochodzi z [Zamazywarki](../zamazywarka/). Testy: `node test/dopasuj.test.mjs`. Uruchom lokalnie z głównego folderu repo: `python3 -m http.server`.

Biblioteki: [pdf.js](https://github.com/mozilla/pdf.js) (Apache 2.0), [fflate](https://github.com/101arrowz/fflate) (MIT). Kroje: Bricolage Grotesque i Figtree (OFL), w `fonty/`. Licencje w `vendor/` i `fonty/`.

Po zmianie plików `.js` podbij numer `?v=` w importach i w `index.html`, żeby przeglądarki nie mieszały wersji.
