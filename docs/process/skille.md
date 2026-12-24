# Skille: stan i propozycje

Sprawdzone 2026-12-24. Wyszukiwarka `npx skills find` była niedostępna w środowisku Claude, więc liczby instalacji pochodzą ze stron skills.sh.

## Stan

`find-skills`, `writing-plans`, `handoff` i `duet-workflow` są włączone na koncie i mają katalogi w `~/.agents/skills` na komputerze Człowieka. Zawartości tych katalogów nie sprawdzano.

`tdd` i `vitest` są od 2026-12-24 w `.claude/skills/`, więc ma je każdy nowy wątek Claude Code w tym repo:

| Skill | Źródło | Commit |
|-------|--------|--------|
| `tdd` | mattpocock/skills, MIT | `688f28b` |
| `vitest` | antfu/skills, MIT, dla Vitest 5.1 | `33347c7` |

Pliki to niezmieniony tekst źródłowy z dołączoną licencją, bez skryptów. `tdd` odsyła też do skilla `codebase-design`, którego nie mamy; nie jest potrzebny.

## Propozycje

| Skill | Po co | Kiedy |
|-------|-------|-------|
| [`tdd`](https://www.skills.sh/mattpocock/skills) (mattpocock/skills, 1,4 mln) | Najpierw test, potem kod. Ważne, gdy autor sam sprawdza swój kod. | ✅ Zainstalowany |
| [`vitest`](https://skills.sh/antfu/skills/vitest) (antfu/skills, 53 tys.) | Aktualna składnia testów, atrapy czasu i zapisu. | ✅ Zainstalowany |
| [`vercel-react-best-practices`](https://www.skills.sh/vercel-labs/agent-skills/vercel-react-best-practices) (ok. 1 mln) | Reguły Reacta. Duża część dotyczy Next.js i serwera. | Później, przy T03 |
| [`web-design-guidelines`](https://www.skills.sh/vercel-labs/agent-skills) (vercel-labs/agent-skills, ok. 1 mln) | Czytelność list, dostępność, formularze. | Później, przy T03 |
| [`webapp-testing`](https://www.skills.sh/anthropics/skills/webapp-testing) (anthropics/skills, 241 tys.) | Testy w prawdziwej przeglądarce. Wymaga Pythona i Playwright; dwa audyty z ostrzeżeniem. | Później, przy T04 |
| [`pwa-development`](https://skills.sh/jwynia/agent-skills/pwa-development) (jwynia/agent-skills, 489) | Praca offline i instalacja. Mała popularność, najpierw przeczytać. | Później, przy T07 |
| [`web-pwa-offline-first`](https://www.skills.sh/agents-inc/skills/web-pwa-offline-first) (201) i [`dexiejs`](https://www.skills.sh/devfirexyz/ui-skills/dexiejs) (139) | IndexedDB i synchronizacja. | Nie instalować: D4 wybiera `localStorage` |

Do code review wystarczy wbudowane `/code-review` w Claude Code. Dla samej kopii JSON nie szukano osobnego skilla; opisuje ją D4.

## Kolejne skille

Najpierw czytamy treść, potem kopiujemy ją do `.claude/skills/` przez PR i dopisujemy źródło z commitem do tabeli wyżej.
