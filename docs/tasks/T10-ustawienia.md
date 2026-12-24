# T10: „Status” i kopia pod kołem zębatym

**Status:** approved (2026-12-24, PR 28) · **Gałąź:** `t10-ustawienia` · **Wykonawca:** Claude Code w trybie solo

## Cel

Na ekranie głównym są tylko sprawy. Kopia zapasowa jest w oknie „Ustawienia”, które otwiera koło zębate w prawym górnym rogu. Napis „Miejsce” nad przełącznikiem zmienia się na „Status”.

## Kontekst

`PLAN.md`: D1 i D4. Dziś kopia to karta na dole strony, pod całą listą. Prototyp i zrzuty są w plikach projektu: `cases/t10/`.

## Do akceptacji

1. **„Status” zamiast „Miejsce”** w dodawaniu i w oknie „Edytuj”, bo to ten sam przełącznik. Nazwy „Teraz”, „Do załatwienia” i „Długoterminowe” zostają.
2. **Koło zębate otwiera okno „Ustawienia”** z całą obecną kartą kopii: data, opis, „Pobierz kopię” i „Wczytaj kopię”. Innych ustawień na razie nie ma.
3. **Przypomnienie o kopii zostaje na ekranie głównym.** Pojawia się tak rzadko jak dziś: po 30 dniach od ostatniej kopii, a bez żadnej po 7 dniach od najstarszej sprawy. Schowane pod kołem niczego by nie przypomniało.
4. **Komunikat o uszkodzonych danych też zostaje**, razem z „Pobierz dane”. Zamiast „na dole strony” kieruje do ustawień.

## Pliki

| Plik | Zmiana |
|------|--------|
| `src/ui/Settings.tsx` | nowy: przycisk z kołem i okno |
| `src/ui/Backup.tsx` | nagłówek `h3`, bez karty i bez `RESTORE_BUTTON_ID` |
| `src/ui/StageField.tsx` | „Status” |
| `src/ui/LoadProblem.tsx` | dwa teksty |
| `src/App.tsx` | nagłówek z kołem, okno zamiast karty, fokus |
| `src/style.css` | nagłówek, koło, sekcja w oknie |
| `src/App.test.tsx`, `src/App.backup.test.tsx`, `src/App.changes.test.tsx` | patrz „Wpływ na testy” |
| `PLAN.md` | D1: napis „Status”; D4: kopia w ustawieniach, przypomnienie na ekranie głównym; wiersz T10 |
| `docs/tasks/T10-ustawienia.md` | status |

Bez zmian w `src/domain/` i `src/storage/`, w tym w formacie danych i kopii. Bez nowych zależności: ikona to SVG w kodzie.

## Interfejsy

```ts
// src/ui/Settings.tsx
export function SettingsButton(props: { onClick: () => void; ref: Ref<HTMLButtonElement> }): ReactNode;
export function Settings(props: { onClose: () => void; children: ReactNode }): ReactNode;
```

`Backup` zachowuje obecne właściwości.

## Reguły

- Koło ma pole 44 × 44 px i nazwę „Ustawienia” dla czytnika ekranu. Działa zawsze, także przy uszkodzonych danych.
- Naraz otwarte jest jedno okno. Wybór poprawnego pliku zamyka „Ustawienia” i otwiera „Wczytać kopię?”.

| Czynność | Co się dzieje | Fokus |
|----------|---------------|-------|
| „Zamknij” lub Esc | okno znika | koło |
| „Pobierz kopię” | okno znika, obecny komunikat o pobraniu | komunikat |
| wybór złego pliku | okno znika, obecny komunikat o błędzie | komunikat |
| wybór dobrego pliku | pytanie „Wczytać kopię?” | pytanie |
| „Anuluj” w pytaniu | sprawy bez zmian, ustawienia nie wracają | koło |
| zamknięcie wyboru pliku bez pliku | „Ustawienia” zostają otwarte | bez zmian |

Nowe teksty:

- uszkodzone dane: „… Pobierz dane, żeby ich nie stracić, a potem wczytaj kopię w ustawieniach (koło zębate u góry).”
- nowsza wersja: „… Jeśli to nie pomoże, pobierz dane i wczytaj kopię w ustawieniach (koło zębate u góry).”

## Wpływ na testy

Prototyp uruchomiono na obecnych 235 testach. Bez zmian w testach nie przechodzą 23, wszystkie w `App.backup.test.tsx` i `App.test.tsx`: szukają kopii na ekranie głównym albo sprawdzają stare teksty. Testy kopii najpierw otworzą „Ustawienia”, a oczekiwane dane i komunikaty zostają. Po „Anuluj” fokus jest na kole, a nie na „Wczytaj kopię”.

## Kroki

W każdym kroku najpierw test, który nie przechodzi, potem kod, na końcu commit.

- [ ] **1. Status.** Grupa „Status” jest w dodawaniu i w edycji, a „Miejsce” nie ma nigdzie.
- [ ] **2. Ustawienia.** Bez kliknięcia nie ma „Kopii zapasowej” na ekranie. Koło otwiera okno, „Zamknij” je zamyka i oddaje fokus. Każdy wiersz tabeli z „Reguł” ma test, oprócz Esc i zamknięcia wyboru pliku, które sprawdza przeglądarka.
- [ ] **3. Komunikaty.** Przypomnienie i „Pobierz kopię teraz” działają bez otwierania ustawień. Przy uszkodzonych danych kopię da się wczytać przez koło.
- [ ] **4. Przeglądarka.** Chromium na zbudowanej aplikacji: 320 px, 360 px i komputer, oba motywy, czcionka 200%, sama klawiatura, pobranie i wczytanie prawdziwego pliku.
- [ ] **5. Dokumenty i PR** ze zrzutami w wątku.

## Poza zakresem

- Inne ustawienia, na przykład motyw lub limit.
- Zmiana działania kopii i terminów przypomnień.
- Zmiana nazw w kodzie (`stage`, `StageField`) i słowa „miejsce” w starszych specyfikacjach.

## Kryteria akceptacji

- [ ] Nad przełącznikiem jest „Status”, przy dodawaniu i w edycji.
- [ ] Kopii zapasowej nie ma na ekranie głównym, a koło w prawym górnym rogu otwiera ją jednym kliknięciem.
- [ ] Przypomnienie i komunikat o uszkodzonych danych widać bez otwierania ustawień.
- [ ] Pobranie, wczytanie i „Cofnij” działają jak dziś.
- [ ] Przy 320 px i przy czcionce 200% nic nie wymaga przewijania w bok.
- [ ] Lint, typecheck, testy i build bez błędów, lokalnie i w CI.
- [ ] Zmienione są tylko pliki z tabeli.

## Na co uważać w review

- **Podmiana w testach** nie może osłabić sprawdzania kopii: przybywa tylko otwarcie ustawień.
- **Merge kodu od razu publikuje aplikację.** Dane się nie zmieniają, więc powrót do poprzedniej wersji jest bezpieczny.
