# Handoff: Cases, po T08

**Zapisano:** 2026-12-24 11:54 CET. Wszystko poniżej było prawdą w tej chwili. Przed działaniem sprawdź repo, PR-y i odpowiedzi Dawida.

- **Stan:** T01–T08 są zmergowane w [KokkerStar/Cases](https://github.com/KokkerStar/Cases) (PR 1–23). MVP z `PLAN.md` jest gotowe i działa pod https://kokkerstar.github.io/Cases/.
- **Każdy merge na `main` publikuje aplikację**, także zmiana samych dokumentów. Robi to zadanie `deploy` w `.github/workflows/ci.yml`.
- **Decyzje:** D1–D7 w `PLAN.md`. D6 opisuje publikację, pracę bez internetu i wspólny adres z Menu, a D7 wygląd.
- **Sprawdzone:** testy i CI oraz opublikowana strona w Chromium na Linuksie: otwarcie, dodanie sprawy i ponowne otwarcie bez sieci. Wygląd z T08 sprawdzono w Chromium przed merge: motywy, szerokości, duża czcionka, klawiatura, kontrast.
- **Niepotwierdzone:** próba kopii z T06 na Windows, przeniesienie prawdziwych spraw na nowy adres oraz telefon, Safari i Firefox, także dla nowego wyglądu. Kroki są w [specyfikacji T07](../tasks/T07-publikacja-i-offline.md), w części „Co robi Człowiek”.
- **Antigravity:** limit wyczerpany, data odnowienia nieznana. Claude pracuje w trybie solo.
- **Użyj skilli:** `duet-workflow` na start, `writing-plans` przy specyfikacji, `tdd` i `vitest` przy kodzie, `handoff` na końcu.

## Następny krok

> **Do:** Claude Code, Architekt w trybie solo · **Zakres:** repo Cases
> 1. Zapytaj Dawida o wynik przeniesienia spraw, próby na telefonie i o nowy wygląd. Błędy, które zgubiłyby sprawy, mają pierwszeństwo.
> 2. Plan nie ma dalszych etapów. Nowe zadania wybierz razem z Dawidem na podstawie codziennego używania i zapisz w `PLAN.md`.
> 3. Kod zaczynaj dopiero po akceptacji i merge specyfikacji.
>
> **Gotowe, gdy:** Dawid potwierdził próbę, a następne zadanie ma specyfikację `proposed` albo Dawid uznał projekt za skończony.
