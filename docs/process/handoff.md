# Handoff: Cases, po T02

**Zapisano:** 2026-12-24 02:58 CET. Wszystko poniżej było prawdą w tej chwili. Przed działaniem sprawdź repo, PR-y i odpowiedzi Dawida.

- **Stan:** T01 i T02 są zmergowane w [KokkerStar/Cases](https://github.com/KokkerStar/Cases) (PR 1–5). Model jest w `src/domain/case.ts`, zapis w `src/storage/`. Ekran jeszcze z nich nie korzysta.
- **Decyzje:** D1–D5 w `PLAN.md`. Przy T02 do D4 doszły dwie reguły ochrony danych.
- **Niepotwierdzone:** czy `npm ci` i `npm run dev` działają na Windows. Dawid o tym nie wspomniał.
- **Niesprawdzone:** zapis w prawdziwej przeglądarce. Testy działają na jsdom.
- **Antigravity:** limit wyczerpany, data odnowienia nieznana. Claude pracuje w trybie solo.
- **Użyj skilli:** `duet-workflow` na start, `writing-plans` przy specyfikacji, `tdd` i `vitest` przy kodzie, `handoff` na końcu.

## Następny krok

> **Do:** Claude Code, Architekt w trybie solo · **Zakres:** repo Cases
> 1. Napisz `docs/tasks/T03-…md` ze statusem `proposed`: trzy miejsca na ekranie i szybkie dodanie sprawy według D1–D3.
> 2. Uwzględnij to, co T02 zostawił na T03: komunikaty dla każdego wyniku `loadCases` i `saveCases`, pobranie surowej treści `raw`, tekst zostający na ekranie po nieudanym zapisie, dzisiejszą datę w strefie użytkownika i jej zmianę przy otwartej aplikacji oraz odświeżanie drugiej karty.
> 3. Kod T03 pisz dopiero po akceptacji Dawida i merge specyfikacji.
>
> **Gotowe, gdy:** PR ze specyfikacją T03 czeka na Dawida.
