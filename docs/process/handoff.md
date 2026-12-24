# Handoff: Cases, po T06

**Zapisano:** 2026-12-24 10:46 CET. Wszystko poniżej było prawdą w tej chwili. Przed działaniem sprawdź repo, PR-y i odpowiedzi Dawida.

- **Stan:** T01–T06 są zmergowane w [KokkerStar/Cases](https://github.com/KokkerStar/Cases) (PR 1–17). Działa pobranie kopii, wczytanie jej z potwierdzeniem i „Cofnij” oraz przypomnienie o kopii (`src/ui/Backup.tsx`, `src/ui/RestoreQuestion.tsx`).
- **Decyzje:** D1–D5 w `PLAN.md`. Przy T06 do D4 doszły zasady kopii, cofania i przypominania.
- **Sprawdzone:** testy i CI oraz zbudowana aplikacja w Chromium na Linuksie: kopia 500 spraw, klawiatura, 320 px, ciemny motyw. Nie sprawdzano Firefoksa ani Safari.
- **Niepotwierdzone:** wynik próby T06 na Windows. Dawid zmergował PR 17, ale w chwili zapisu nie napisał, czy pięć kroków ze specyfikacji się zgadzało.
- **Antigravity:** limit wyczerpany, data odnowienia nieznana. Claude pracuje w trybie solo.
- **Użyj skilli:** `duet-workflow` na start, `writing-plans` przy specyfikacji, `tdd` i `vitest` przy kodzie, `handoff` na końcu.

## Następny krok

> **Do:** Claude Code, Architekt w trybie solo · **Zakres:** repo Cases
> 1. Zapytaj Dawida, czy aplikacja ma mieć publiczny adres. `PLAN.md` zostawia tę decyzję Człowiekowi. Repo jest publiczne, a sprawy zostają w przeglądarce i nie trafiają na serwer.
> 2. Napisz `docs/tasks/T07-…md` ze statusem `proposed`: publikacja, ikona i działanie bez internetu.
> 3. Uwzględnij, że nowy adres zaczyna z pustą listą, a sprawy przenosi się kopią z T06. Na GitHub Pages wszystkie strony jednego konta mają wspólny `localStorage`, więc sprawdź, czy klucze `cases.*` z niczym się nie zderzą.
> 4. Rozstrzygnij, jak aplikacja offline dostaje nową wersję. Stara wersja z pamięci podręcznej nie odczyta danych zapisanych nowszą `schemaVersion`.
> 5. Kod T07 pisz dopiero po akceptacji Dawida i merge specyfikacji.
>
> **Gotowe, gdy:** PR ze specyfikacją T07 czeka na Dawida.
