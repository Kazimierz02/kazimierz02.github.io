# Filtr CV

Pomocnik dla HR: porównuje CV z wymaganiami ogłoszenia, układa je według dopasowania i zamazuje dane kandydatów. Działa w całości w przeglądarce, bez serwera i bez wysyłania plików.

1. Wklej link do ogłoszenia albo jego treść. Strona pokaże najważniejsze informacje, wypisze wymagania i podzieli je na konieczne i mile widziane. Możesz je poprawić.
2. Dodaj CV: PDF, DOCX, TXT, zdjęcie lub skan.
3. Porównaj kandydatów: każdy ma ogólną ocenę i wykres liniowy kategorii. Po otwarciu kandydata każda kategoria ma własny wykres liniowy, na którym jeden punkt to jedno wymaganie.
4. Otwórz kandydata, żeby zobaczyć, na podstawie którego zdania z CV uznano wymaganie za spełnione.

**Jak liczy:** szuka słów i ich synonimów (`dopasuj.js`), poziomu języka, wykształcenia, prawa jazdy i lat pracy z dat. Konieczne wymaganie waży 3, mile widziane 1. Cechy miękkie nie wpływają na wynik. Wymagania dotyczące wieku, płci itp. są pomijane.

**Ograniczenia:** nie rozumie sensu tekstu, tylko szuka słów, więc może pominąć dobrego kandydata, który opisał doświadczenie inaczej. Staż to suma wszystkich prac, nie tylko tych w branży. Decyzję podejmuje człowiek.

**Link do ogłoszenia:** strona na GitHub Pages nie może sama otworzyć innej witryny, więc robi to [Jina Reader](https://jina.ai/reader). Dostaje tylko adres ogłoszenia, z odizolowanej ramki `pobierz.html`, która nie ma dostępu do CV. Bez klucza jest limit zapytań na minutę, a część portali blokuje odczyt. Wtedy trzeba wkleić treść.

Zamazywanie pochodzi z [Zamazywarki](../zamazywarka/). Testy: `node test/dopasuj.test.mjs`. Uruchom lokalnie z głównego folderu repo: `python3 -m http.server`.

Biblioteki: [pdf.js](https://github.com/mozilla/pdf.js) (Apache 2.0), [fflate](https://github.com/101arrowz/fflate) (MIT). Licencje w `vendor/`.

Po zmianie plików `.js` podbij numer `?v=` w importach i w `index.html`, żeby przeglądarki nie mieszały wersji.
