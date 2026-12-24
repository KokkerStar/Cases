# T08: Wygląd według zasad Apple

**Status:** done (2026-12-24, PR 23) · **Gałąź:** `t08-wyglad` · **Wykonawca:** Claude Code w trybie solo

## Cel

Cases wygląda spokojnie i czytelnie, a przyciski, okna i komunikaty reagują od razu. Działanie aplikacji się nie zmienia.

## Kontekst

Zasady pochodzą ze skilla [`apple-design`](https://github.com/emilkowalski/skills) (emilkowalski/skills). Prototyp działa, a zrzuty przed i po są w wątku T07 projektu. Jego kod leży w plikach projektu: `cases/t08/prototyp.patch`.

## Do akceptacji

1. **Karty na szarym tle.** Każda lista, dodawanie, „Do sprawdzenia” i kopia to osobna karta. Ramki znikają.
2. **Jeden wyróżniony przycisk w formularzu lub oknie:** „Dodaj”, „Zapisz”, „Zastąp sprawy kopią”. Kolor to granat z ikony, a w ciemnym motywie jasny błękit. Pozostałe przyciski są ciche.
3. **Miejsce wybiera się przełącznikiem z trzema polami** zamiast kółek. Pod spodem zostają zwykłe pola radio, więc klawiatura i czytnik ekranu działają jak dotąd.
4. **Ruch jest krótki i tylko tam, gdzie coś wyjaśnia:** naciśnięcie przycisku, pojawienie się okna i komunikatu. Znikanie jest natychmiastowe.
5. **Bez gestów przeciągania i bez biblioteki animacji.** Większość skilla dotyczy przesuwania palcem, a Cases niczego się nie przesuwa. „Przesuń, żeby zamknąć” to osobny pomysł na później.

## Pliki

| Plik | Zmiana |
|------|--------|
| `src/style.css` | kolory jako zmienne, karty, przyciski, przełącznik, okno, komunikat |
| `src/ui/StageField.tsx` | jeden `div` wokół pól radio, potrzebny na tło przełącznika |
| `index.html` | `theme-color` zgodny z nowym tłem |
| `PLAN.md` | nowa decyzja D7, wiersz T08 |
| `docs/tasks/T08-wyglad.md` | status |

Bez nowych zależności. Teksty i układ kolejności na ekranie zostają.

## Reguły

- Przycisk zmniejsza się do 97% już przy naciśnięciu, w 100 ms. Okno pojawia się w 300 ms, komunikat w 250 ms, bez odbicia. Animujemy tylko `transform` i `opacity`, a nic nie blokuje klikania.
- Komunikat z „Cofnij” jest półprzezroczysty, z rozmyciem tła. Treść pod nim nie może utrudniać czytania.
- Nagłówek „Cases” ma ciaśniejsze litery i mniejszą interlinię. Rozmiary są w `rem`, więc rosną z ustawieniem czcionki.
- Na ekranie dotykowym przyciski i pola przełącznika mają co najmniej 44 px wysokości.
- Kontrast tekstu wynosi co najmniej 4,5:1, a obramowania pól i fokusa 3:1, w obu motywach.
- `prefers-reduced-motion`: bez przesuwania i skalowania, zostaje przenikanie. `prefers-reduced-transparency`: pełne tło komunikatu. `prefers-contrast: more`: wyraźne obramowania.

## Kroki

- [ ] **1. Kod.** Prototyp przeniesiony na gałąź i przejrzany linia po linii. Nowych testów jednostkowych nie ma, bo jsdom nie rysuje stylów. Obecne testy przechodzą bez zmian.
- [ ] **2. Przeglądarka.** Chromium na zbudowanej aplikacji:
  - oba motywy, 320 px, 390 px i komputer, czcionka powiększona do 200%,
  - lista, edycja, wczytanie kopii, pytanie przy pełnym „Teraz”, komunikat, uszkodzone dane,
  - klawiatura: widoczny fokus wszędzie, strzałki w przełączniku, Esc w oknie,
  - ograniczony ruch, wysoki kontrast i zmierzony kontrast kolorów,
  - wysokość przycisków na ekranie dotykowym.
- [ ] **3. Dokumenty i PR** ze zrzutami w wątku.

## Poza zakresem

- Gesty, nowe ikony w interfejsie, zmiana tekstów, zmiana kolejności sekcji, animacja przesuwania spraw między listami.

## Kryteria akceptacji

- [ ] Lint, typecheck, testy i build bez błędów, bez zmian w plikach testów.
- [ ] Każda próba z kroku 2 ma opisany wynik w PR.
- [ ] Przy 320 px i przy czcionce 200% nic nie wymaga przewijania w bok.
- [ ] Zmienione są tylko pliki z tabeli.

## Na co uważać w review

- **Selektor głównego przycisku** nie może objąć przycisków z pytania, którą sprawę odłożyć.
- **Pola radio są przezroczyste, a nie ukryte.** `display: none` zabrałby im klawiaturę.
