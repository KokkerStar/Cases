# Handoff: Cases, po planowaniu

**Zapisano:** 2026-12-24 02:40 CET. Wszystko poniżej było prawdą w tej chwili. Przed działaniem sprawdź repo, PR-y i odpowiedzi Dawida.

- **Zadanie:** T01, szkielet i CI, [spec](../tasks/T01-szkielet.md), status `approved`
- **Stan:** dokumenty są w PR z gałęzi `docs-start` w [KokkerStar/Cases](https://github.com/KokkerStar/Cases). Repo jest publiczne. Kodu i CI jeszcze nie ma.
- **Od → do:** Architekt → Człowiek (merge dokumentów), potem Architekt w trybie solo
- **Antigravity:** limit wyczerpany, data odnowienia nieznana. Budowniczy nieaktywny do odwołania przez Dawida.

## Czeka na Dawida

Merge PR z dokumentami. Decyzje D1–D5 i T01 zaakceptował 2026-12-24.

## Sprawdzone

- Wersje z T01 działają razem na Linuksie z Node 24.24.0. Windows nie był sprawdzany.
- Szkic `docs/szkice/case.ts` przechodzi lint, typecheck i 7 testów. Trafia do `src/domain/` w T02, nie w T01.

## Skille

- **Użyj w następnym wątku:** `duet-workflow` na start, `writing-plans` przy specyfikacji T02, `handoff` na końcu.
- **Do doinstalowania przed T02:** `tdd`, `vitest`. Uzasadnienie i komendy: [skille.md](skille.md).

## Następny krok

> **Do:** Claude Code, Architekt w trybie solo · **Zakres:** repo Cases
> 1. Sprawdź, że PR z dokumentami jest zmergowany.
> 2. Wykonaj T01 na gałęzi `t01-szkielet` od świeżego `main` i otwórz PR.
>
> **Gotowe, gdy:** PR z T01 ma zielone CI i czeka na merge Dawida.
