# Handoff: Cases, po T05

**Zapisano:** 2026-12-24 10:12 CET. Wszystko poniżej było prawdą w tej chwili. Przed działaniem sprawdź repo, PR-y i odpowiedzi Dawida.

- **Stan:** T01–T05 są zmergowane w [KokkerStar/Cases](https://github.com/KokkerStar/Cases) (PR 1–14). Działa pasek „Do sprawdzenia” z przeglądem jednym kliknięciem (`src/ui/ReviewBar.tsx`). Data przeglądu uwzględnia termin (`nextReview` w `src/domain/case.ts`).
- **Decyzje:** D1–D5 w `PLAN.md`. Przy T05 do D3 doszły zasady terminu, paska i „Po terminie”.
- **Sprawdzone:** testy i CI oraz zbudowana aplikacja w Chromium na Linuksie: klawiatura, 320 px, ciemny motyw. Nie sprawdzano Firefoksa ani Safari.
- **Niepotwierdzone:** czy aplikacja działa u Dawida na Windows i czy edycja oraz pasek są wygodne. Dawid zmergował T04 i T05, ale o tym nie wspomniał.
- **Antigravity:** limit wyczerpany, data odnowienia nieznana. Claude pracuje w trybie solo.
- **Użyj skilli:** `duet-workflow` na start, `writing-plans` przy specyfikacji, `tdd` i `vitest` przy kodzie, `handoff` na końcu.

## Następny krok

> **Do:** Claude Code, Architekt w trybie solo · **Zakres:** repo Cases
> 1. Napisz `docs/tasks/T06-…md` ze statusem `proposed`: eksport, wczytanie kopii i przypomnienie o kopii według D4.
> 2. Rozstrzygnij, jak wczytanie kopii zastępuje dane uszkodzone lub z nowszej wersji. Dziś `saveCases` (`src/storage/local.ts`) celowo wtedy odmawia, a D4 pozwala je zastąpić tylko świadomie, kopią.
> 3. Rozstrzygnij, gdzie zapisać datę ostatniej kopii, potrzebną do przypomnienia po 30 dniach. Format `cases.v1` nie ma na nią pola.
> 4. Ustal, kiedy prosić o trwały zapis (`navigator.storage.persist()`) i co pokazać, gdy przeglądarka odmówi.
> 5. Zaplanuj próbę Dawida na kopii danych. Błąd w tym zadaniu kasuje dane, więc `PLAN.md` wymaga jej od Człowieka.
> 6. Kod T06 pisz dopiero po akceptacji Dawida i merge specyfikacji.
>
> **Gotowe, gdy:** PR ze specyfikacją T06 czeka na Dawida.
