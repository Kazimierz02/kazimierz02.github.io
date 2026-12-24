---
name: zamazywanie-rodo
description: Użyj przy każdej zmianie w Zamazywarce (wykrywanie twarzy i danych, zamazywanie, zapis zdjęcia) oraz gdy ktoś prosi o nowy typ danych do zamazania.
---

# Zasady

1. Zdjęcie nie opuszcza urządzenia. Żadnych zewnętrznych skryptów, API, analityki ani czcionek. Nie poluzowuj `Content-Security-Policy` w `index.html`; biblioteki trzymaj w `vendor/`.
2. Zamazanie ma być nieodwracalne: najpierw uśrednienie do kilku kolorów, potem wygładzenie. Nie zastępuj go `filter: blur()`.
3. Zapisuj zawsze nowy plik z płótna, bez EXIF (lokalizacja, data, model telefonu).
4. Lepiej zamazać za dużo niż za mało. Użytkownik może usunąć pole stuknięciem.
5. Błąd wykrywania musi być widoczny. Nigdy nie pokazuj „0 twarzy”, gdy model się nie wczytał.
6. W testach i przykładach używaj tylko zmyślonych danych.
7. Nie pisz, że aplikacja „zapewnia zgodność z RODO”. To narzędzie pomocnicze, wynik sprawdza człowiek.

`silnik.js` i `dane.js` są wspólne z Filtrem CV (`../mlodszy-specjalista-hr/`). Po zmianie uruchom też `node ../mlodszy-specjalista-hr/test/dopasuj.test.mjs`.

# Nowy typ danych

1. Dodaj wzorzec do `WZORCE` albo etykietę do `ETYKIETA` w `dane.js`.
2. Dodaj do `test/dane.test.mjs` przykład, który ma zostać trafiony, i zwykły tekst, który ma zostać nietknięty.
3. Uruchom `node test/dane.test.mjs`, potem sprawdź stronę lokalnie: `python3 -m http.server`.
