# Handoff: Cases, po T04

**Zapisano:** 2026-12-24 03:23 CET. Wszystko poniżej było prawdą w tej chwili. Przed działaniem sprawdź repo, PR-y i odpowiedzi Dawida.

- **Stan:** T01–T04 są zmergowane w [KokkerStar/Cases](https://github.com/KokkerStar/Cases) (PR 1–11). Sprawy można dodawać, edytować, przenosić, zamykać i przywracać. Ekran składa `src/App.tsx`, a każda zmiana danych przechodzi przez `change` w `src/ui/useCases.ts`.
- **Decyzje:** D1–D5 w `PLAN.md`. Przy T04 do D1–D3 doszły zasady zamykania, przywracania, pełnego „Teraz” i daty przeglądu.
- **Sprawdzone:** testy i CI oraz zbudowana aplikacja w Chromium na Linuksie: klawiatura, dwie karty, 320 px. Okna edycji nie sprawdzano w Firefoksie ani Safari.
- **Niepotwierdzone:** czy aplikacja działa u Dawida na Windows i czy edycja jest wygodna. Dawid zmergował T04, ale o tym nie wspomniał.
- **Antigravity:** limit wyczerpany, data odnowienia nieznana. Claude pracuje w trybie solo.
- **Użyj skilli:** `duet-workflow` na start, `writing-plans` przy specyfikacji, `tdd` i `vitest` przy kodzie, `handoff` na końcu.

## Następny krok

> **Do:** Claude Code, Architekt w trybie solo · **Zakres:** repo Cases
> 1. Napisz `docs/tasks/T05-…md` ze statusem `proposed`: pasek „Do sprawdzenia” i przegląd jednym kliknięciem według D3. Wybór spraw jest gotowy w `selectAttention` (`src/domain/case.ts`), ale ekran z niego nie korzysta.
> 2. Uwzględnij to, co T03 i T04 zostawiły na T05: wyróżnienie spraw po terminie i odświeżanie dzisiejszej daty po powrocie do okna.
> 3. Rozstrzygnij lukę w D3: „zostaw” ustawia nową datę przeglądu, ale sprawa z terminem do 3 dni nadal spełnia warunek paska, więc z niego nie zniknie.
> 4. Ustal, jak „przenieś” z paska działa przy pełnym „Teraz”. Pytanie jest w `src/ui/PostponeQuestion.tsx` i dziś działa tylko wewnątrz formularza.
> 5. Kod T05 pisz dopiero po akceptacji Dawida i merge specyfikacji.
>
> **Gotowe, gdy:** PR ze specyfikacją T05 czeka na Dawida.
