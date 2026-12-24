# Zamazywarka

Strona na telefon: robisz zdjęcie, a twarze i dane osobowe zamazują się automatycznie. Całość działa w przeglądarce, zdjęcie nie jest nigdzie wysyłane.

**Wykrywa:** twarze, imiona i nazwiska, PESEL, telefony, e-maile, adresy, daty, numery kont, kart i dokumentów, NIP oraz tablice rejestracyjne, jeśli da się je odczytać.

**Ręcznie:** przeciągnij palcem, aby zamazać; stuknij pole, aby je usunąć.

**Ograniczenia:** automat może pominąć twarz z profilu, pismo odręczne, tekst pod kątem lub tablicę z daleka. Przed użyciem zdjęcia trzeba je obejrzeć. Samo zamazanie nie gwarantuje zgodności z RODO.

Uruchomienie lokalne: `python3 -m http.server`, potem http://localhost:8000. Test: `node test/dane.test.mjs`.

Biblioteki w `vendor/`: [face-api](https://github.com/vladmandic/face-api) (MIT), [tesseract.js](https://github.com/naptha/tesseract.js) (Apache 2.0). Licencje w `vendor/licencje/`.
