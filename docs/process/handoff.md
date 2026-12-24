# Handoff: Cases, po T03

**Zapisano:** 2026-12-24 03:12 CET. Wszystko poniżej było prawdą w tej chwili. Przed działaniem sprawdź repo, PR-y i odpowiedzi Dawida.

- **Stan:** T01–T03 są zmergowane w [KokkerStar/Cases](https://github.com/KokkerStar/Cases) (PR 1–8). Aplikacja pokazuje trzy listy, dodaje sprawy i zapisuje je w przeglądarce. Ekran jest w `src/App.tsx` i `src/ui/`.
- **Decyzje:** D1–D5 w `PLAN.md`. Przy T03 do D1 i D2 doszły zasady szybkiego dodawania i zawsze rozwiniętych list.
- **Sprawdzone:** testy i CI oraz zbudowana aplikacja w Chromium na Linuksie, także z dwiema kartami i przy 320 px.
- **Niepotwierdzone:** czy `npm ci` i `npm run dev` działają na Windows oraz czy dodawanie jest dla Dawida wygodne. Dawid zmergował T03, ale o tym nie wspomniał.
- **Antigravity:** limit wyczerpany, data odnowienia nieznana. Claude pracuje w trybie solo.
- **Użyj skilli:** `duet-workflow` na start, `writing-plans` przy specyfikacji, `tdd` i `vitest` przy kodzie, `handoff` na końcu.

## Następny krok

> **Do:** Claude Code, Architekt w trybie solo · **Zakres:** repo Cases
> 1. Napisz `docs/tasks/T04-…md` ze statusem `proposed`: edycja, przenoszenie i zamykanie spraw według D1–D3.
> 2. Uwzględnij to, co T03 zostawił na T04: pilność, termin i notatkę wraz z pokazaniem ich na liście oraz pytanie, którą sprawę odłożyć, gdy „Teraz” jest pełne. Dotyczy ono też szybkiego dodawania, które dziś tylko odmawia.
> 3. Ustal, co dzieje się z `reviewOn` przy edycji i przenoszeniu, jak przywrócić zamkniętą sprawę i co widać, gdy wszystkie są zamknięte. Dziś są wtedy trzy puste listy bez komunikatu.
> 4. Każda zmiana ma czytać zapis od nowa tuż przed zapisaniem, tak jak `add` w `src/ui/useCases.ts`. Inaczej druga karta skasuje cudze zmiany.
> 5. Kod T04 pisz dopiero po akceptacji Dawida i merge specyfikacji.
>
> **Gotowe, gdy:** PR ze specyfikacją T04 czeka na Dawida.
