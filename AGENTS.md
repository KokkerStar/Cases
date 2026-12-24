# AGENTS.md: zasady pracy w projekcie Cases

Cases to lekka aplikacja local-first obok zwykłego kalendarza. Trzyma bieżące sprawy i długoterminowe założenia bez godziny i pilnuje, żeby żadna nie zniknęła z oczu. Zakres, model danych i decyzje są w `PLAN.md`.

## Role

| Rola | Kto | Co robi |
|------|-----|---------|
| **Człowiek** | Dawid | Akceptuje decyzje i specyfikacje, merguje PR-y na `main`. |
| **Architekt** | Claude Code | Pisze plan i specyfikacje, prowadzi gałęzie i PR-y, robi review. |
| **Budowniczy** | Antigravity, **nieaktywny** | Pisze kod i testy według specyfikacji. Nie używa gita. |

### Tryb solo (od 2026-12-24 do odwołania przez Człowieka)

Limit Antigravity jest wyczerpany. Claude Code pisze kod i testy sam, według tej samej specyfikacji i listy plików. Opis PR mówi wprost, że autor sam sprawdzał swój kod, więc Człowiek przegląda diff przed merge.

## Cykl zadania

1. Architekt pisze `docs/tasks/TNN-slug.md` ze statusem `proposed`.
2. Człowiek akceptuje słowami. Dopiero wtedy status zmienia się na `approved` i zaczyna się kod.
3. Gałąź `tNN-slug` powstaje od świeżego `main`. Najpierw test, który nie przechodzi, potem kod.
4. PR zawiera: co zrobiono, kryteria akceptacji z dowodem, odstępstwa, ryzyka. CI jest zielone.
5. Człowiek merguje. Status `done` dopisujemy w następnym PR.

Jedno zadanie to jedna gałąź, jeden PR i świeży czat. Następne zadanie startuje po merge poprzedniego.

## Twarde zasady

- Merguje tylko Człowiek. Agenci nie pushują na `main` i nie używają `--force`.
- Zmieniamy tylko pliki wymienione w specyfikacji. Potrzebę zmiany innego pliku zgłaszamy w PR.
- Decyzja o architekturze, modelu danych lub zakresie trafia do `PLAN.md` w tym samym PR.
- Nowa zależność wymaga uzasadnienia w specyfikacji.
- Repo nie zawiera sekretów ani plików kopii z prawdziwymi sprawami.
- Z Człowiekiem rozmawiamy po polsku, prostym językiem.

## Skille

| Skill | Kiedy |
|-------|-------|
| `find-skills` | Na starcie projektu, przed wyborem biblioteki i przy nietypowym problemie. |
| `writing-plans` | Gdy zadanie ma kilka kroków lub warstw. Plany trzymamy w `docs/tasks/`. |
| `handoff` | Na końcu wątku. Blok trafia do `docs/process/handoff.md`. |
| `tdd` | Przy każdej zmianie w `src/domain/` i `src/storage/`. Miejsca testów wskazuje zaakceptowana specyfikacja, więc nie pytamy o nie drugi raz. |
| `vitest` | Przy pisaniu testów i atrap oraz przy konfiguracji Vitest. |
| `duet-workflow` | Przy pytaniach o role, formaty i powrót do pracy z Budowniczym. |

`tdd` i `vitest` są w `.claude/skills/`. Pozostałe są zainstalowane na koncie i w `~/.agents/skills`, więc nie kopiujemy ich do repo. Propozycje kolejnych są w `docs/process/skille.md`.

## Komendy

`npm ci`, `npm run dev`, `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`

PR jest gotowy, gdy przechodzą lint, typecheck, testy i build.

## Kod

- TypeScript `strict`, bez `any`.
- `src/domain/`: typy i czyste funkcje. Bez Reacta, bez zapisu, a dzisiejsza data przychodzi jako parametr.
- `src/storage/`: zapis, odczyt i kopia JSON. Dane z zewnątrz są sprawdzane przed użyciem.
- `src/ui/`: komponenty Reacta.
- Testy leżą obok kodu jako `*.test.ts` i `*.test.tsx`.

## Środowisko: Windows i PowerShell 5.1

- Node 24 przez `fnm`; wersję podaje `.node-version`. W nowym oknie: `fnm env --use-on-cd | Out-String | Invoke-Expression`, potem `fnm use`.
- PowerShell 5.1 nie zna `&&`. Komendy podajemy w osobnych liniach.
- Gdy PowerShell blokuje `npm.ps1`, używamy `npm.cmd`.
- Końce linii to `LF`, pilnuje ich `.gitattributes`. Pliki tekstowe zapisujemy jako UTF-8; `>` w PowerShell 5.1 zapisuje UTF-16, więc go do tego nie używamy.
- Vite 8 korzysta z binariów `.node` osobnych dla każdego systemu. `node_modules` nie przenosimy między Windows, WSL i Linuksem ani nie commitujemy.
- Przy błędzie `EPERM` na pliku `.node`: zatrzymaj własny `npm run dev`, potem powtórz `npm ci`.
