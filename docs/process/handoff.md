# Handoff: Cases, po T01

**Zapisano:** 2026-12-24 02:46 CET. Wszystko poniżej było prawdą w tej chwili. Przed działaniem sprawdź repo, PR-y i odpowiedzi Dawida.

- **Stan:** PR 1 (dokumenty) i PR 2 (T01) są zmergowane w [KokkerStar/Cases](https://github.com/KokkerStar/Cases). Zasady, plan i decyzje D1–D5 (zaakceptowane) są w repo: `AGENTS.md`, `PLAN.md`.
- **Niepotwierdzone:** czy `npm ci` i `npm run dev` działają na Windows. Dawid napisał „gotowe” i zmergował PR, ale o Windows nie wspomniał.
- **Antigravity:** limit wyczerpany, data odnowienia nieznana. Claude pracuje w trybie solo.
- **Skille:** `tdd` i `vitest` są w `.claude/skills/`, źródła w `docs/process/skille.md`.
- **Użyj skilli:** `duet-workflow` na start, `writing-plans` przy T02, `tdd` i `vitest` przy kodzie, `handoff` na końcu.

## Następny krok

> **Do:** Claude Code, Architekt w trybie solo · **Zakres:** repo Cases
> 1. Na gałęzi z dokumentami napisz `docs/tasks/T02-…md` ze statusem `proposed`: przeniesienie szkicu z `docs/szkice/` do `src/domain/` oraz zapis w `localStorage` według D4.
> 2. Kod T02 pisz dopiero po akceptacji Dawida i merge specyfikacji.
>
> **Gotowe, gdy:** PR ze specyfikacją T02 czeka na Dawida.
