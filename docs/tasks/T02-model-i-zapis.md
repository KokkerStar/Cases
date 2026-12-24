# T02: Model spraw i zapis w przeglądarce

**Status:** done (2026-12-24, PR 5) · **Gałąź:** `t02-model-i-zapis` · **Wykonawca:** Claude Code w trybie solo

## Cel

Typ `Case`, filtry oraz odczyt i zapis w `localStorage`, które nigdy po cichu nie gubią ani nie nadpisują danych. Na ekranie nic się jeszcze nie zmienia.

## Kontekst

`PLAN.md`: D1–D4 i „Przypadki brzegowe”. Szkic w `docs/szkice/` sprawdzono 2026-12-24 w `src/domain/`: testy, lint i typecheck przechodzą bez zmian.

## Do akceptacji

Plan tego nie rozstrzyga, a akceptacja specyfikacji to zatwierdza:

1. **Jedna zła sprawa blokuje odczyt całości.** Aplikacja nie pomija jej po cichu, bo wtedy następny zapis usunąłby ją na zawsze.
2. **Zapis sam chroni dane, których nie rozumie.** Gdy w przeglądarce leżą dane uszkodzone lub z nowszej wersji, `saveCases` odmawia. Świadome zastąpienie ich kopią dojdzie w T06.

## Pliki

| Plik | Zmiana |
|------|--------|
| `src/domain/case.ts`, `src/domain/case.test.ts` | przeniesione z `docs/szkice/` przez `git mv`, plus `isLocalDate` |
| `src/storage/format.ts`, `src/storage/format.test.ts` | nowe: tekst JSON ↔ sprawy, z kontrolą danych |
| `src/storage/local.ts`, `src/storage/local.test.ts` | nowe: odczyt i zapis w `localStorage` |
| `PLAN.md` | nowa ścieżka modelu, dwie reguły z „Do akceptacji” w D4, link do specyfikacji |
| `docs/tasks/T02-model-i-zapis.md` | status |

Reszta pozostaje nietknięta. Bez nowych zależności.

## Interfejsy

```ts
// src/domain/case.ts: obecne eksporty bez zmian oraz
export function isLocalDate(value: unknown): value is LocalDate;

// src/storage/format.ts, bez dostępu do localStorage; T06 użyje go do kopii
export const SCHEMA_VERSION = 1;
export type ParseResult =
  | { ok: true; cases: Case[] }
  | { ok: false; reason: 'corrupt' | 'newer-version' };
export function parseCases(text: string): ParseResult;
export function serializeCases(cases: readonly Case[]): string;

// src/storage/local.ts
export const STORAGE_KEY = 'cases.v1';
export type LoadResult =
  | { ok: true; cases: Case[] }
  | { ok: false; reason: 'corrupt' | 'newer-version'; raw: string }
  | { ok: false; reason: 'unavailable' };
export type SaveResult =
  | { ok: true }
  | { ok: false; reason: 'protected' | 'invalid' | 'write-failed' };
export function loadCases(): LoadResult;
export function saveCases(cases: readonly Case[]): SaveResult;
```

`raw` to nietknięta treść, którą T03 pozwoli pobrać. Komunikaty po polsku powstają w T03.

## Reguły kontroli danych

- Całość: obiekt z `schemaVersion` i tablicą `cases`. Wersja całkowita większa niż 1 daje `newer-version`, sprawdzane przed sprawami. Każda inna wersja niż 1 to `corrupt`.
- `id` i `title`: tekst, który nie jest pusty ani złożony z samych spacji. `id` się nie powtarza.
- `note`: tekst. `urgent`: `true` lub `false`. `stage`: `now`, `todo` albo `longterm`.
- `reviewOn`: istniejąca data `RRRR-MM-DD`. `dueOn`: taka data albo `null`.
- `createdAt`: dokładnie format `Date.prototype.toISOString()`, bo sortowanie porównuje teksty. `closedAt`: to samo albo `null`.
- Brak pola to `corrupt`. Nieznane pola pomijamy, a wynik zawiera tylko pola z `Case`. Nowe pole w przyszłości wymaga więc podniesienia `schemaVersion`.
- Więcej niż 5 spraw w „Teraz” jest poprawne (D2).

## Kroki

W każdym kroku najpierw test, który nie przechodzi, potem kod, na końcu commit.

- [ ] **1. Model.** `git mv` szkicu, `npm test` przechodzi. Potem test `isLocalDate`:
  - `true`: `'2026-12-24'`, `'2028-02-29'`
  - `false`: `'2026-02-30'`, `'2026-13-01'`, `'2026-1-5'`, `'2026-12-24T00:00:00Z'`, `''`, `null`, `20261224`
- [ ] **2. Format.** Testy w `format.test.ts`:
  - Zapisane i odczytane sprawy są identyczne, także z polskimi znakami, zamknięciem i terminem. Pusta lista też.
  - `serializeCases([])` po `JSON.parse` daje `{ schemaVersion: 1, cases: [] }`.
  - `exportedAt` na górze i nieznane pole w sprawie nie przeszkadzają, a nieznanego pola nie ma w wyniku.
  - `schemaVersion: 2` z nieznanym kształtem spraw daje `newer-version`.
  - Tabela `test.each` → `corrupt`: `''`, `'{'`, `'null'`, `'[]'`, brak `cases`, `schemaVersion` równe `0`, `1.5` i `'1'`, a także po jednym przykładzie złamania każdej reguły pola, brak pola i powtórzone `id`.
  - Jedna zła sprawa obok dobrej daje `corrupt`, a nie listę z jedną sprawą.
  - Sześć spraw w „Teraz” wczytuje się w całości.
- [ ] **3. Odczyt i zapis.** Testy w `local.test.ts` na prawdziwym `localStorage` z jsdom, czyszczonym po każdym teście:
  - Brak klucza → `{ ok: true, cases: [] }`. Po zapisie odczyt zwraca te same sprawy.
  - Uszkodzone i nowsze dane: `loadCases` zwraca powód i `raw`, `saveCases` zwraca `protected`, a treść pod kluczem jest identyczna jak przed próbą.
  - Sprawa z pustym tytułem lub powtórzone `id`: `invalid`, poprzednie dane zostają. Zapis przepuszcza przez `parseCases` to, co ma zapisać, więc nie utworzy danych, których sam nie odczyta.
  - `setItem` rzuca `QuotaExceededError` → `write-failed`, poprzednie dane zostają.
  - Samo sięgnięcie do `window.localStorage` rzuca `SecurityError` → odczyt `unavailable`, zapis `write-failed`. Żadna funkcja nie rzuca wyjątku.
- [ ] **4. Dokumenty i PR.** `PLAN.md`, lint, typecheck, testy, build, PR z raportem. Merguje Człowiek.

Awarie przeglądarki udajemy przez `vi.spyOn(Storage.prototype, 'setItem')` i `vi.spyOn(window, 'localStorage', 'get')`. Oba sposoby sprawdzono w tym repo.

## Poza zakresem

- T03: ekran, komunikaty, tworzenie sprawy, listy „Do załatwienia” i „Długoterminowe”, dzisiejsza data, odświeżanie drugiej karty.
- T04: przenoszenie i zamykanie. T06: kopia, jej wczytanie i `navigator.storage.persist()`.

## Kryteria akceptacji

- [ ] Wszystkie testy z kroków 1–3 istnieją i przechodzą.
- [ ] Lint, typecheck, testy i build bez błędów, lokalnie i w CI.
- [ ] `docs/szkice/` nie istnieje, a `PLAN.md` wskazuje `src/domain/case.ts`.
- [ ] `src/domain/` nie importuje Reacta ani `src/storage/` i nie czyta zegara.
- [ ] Zmienione są tylko pliki z tabeli.

## Na co uważać w review

- **Dwie karty:** obie mogą zapisać i wygrywa ostatnia. T02 tego nie rozwiązuje; T03 odświeża drugą kartę.
- **Kontrola danych:** `JSON.parse` zwraca `any`, więc wynik trafia do `unknown`, bez rzutowania `as Case`.
