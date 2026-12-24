# T03: Lista i dodawanie spraw

**Status:** done (2026-12-24, PR 8) · **Gałąź:** `t03-lista-i-dodawanie` · **Wykonawca:** Claude Code w trybie solo

## Cel

Po otwarciu widać trzy miejsca ze sprawami. Nową sprawę dodaje się jednym polem i klawiszem Enter, a wpisany tekst nigdy nie ginie po cichu.

## Kontekst

`PLAN.md`: D1–D4 i „Przypadki brzegowe”. Model jest w `src/domain/case.ts`, zapis w `src/storage/`. Ekran jeszcze z nich nie korzysta.

## Do akceptacji

Plan tego nie rozstrzyga, a akceptacja specyfikacji to zatwierdza:

1. **Przy dodawaniu podaję tylko treść i miejsce.** Domyślnie zaznaczone jest „Do załatwienia” i po każdym dodaniu wybór tam wraca. Pilność, termin i notatka dojdą w T04 razem z edycją.
2. **Pełne „Teraz” na razie odmawia.** Przy 5 sprawach aplikacja prosi o wybranie innego miejsca, a tekst zostaje w polu. Pytanie, którą sprawę odłożyć (D2), dojdzie w T04, bo wymaga przenoszenia.
3. **Wszystkie trzy listy są zawsze rozwinięte**, w kolejności: Teraz, Do załatwienia, Długoterminowe. Każda ma tę samą kolejność spraw: pilne, najbliższy termin, najstarsze. Nowa sprawa trafia więc na dół.

Do T04 dodanej sprawy nie da się poprawić ani zamknąć. Do T06 nie ma kopii, więc to wersja do wypróbowania, a nie na prawdziwe sprawy.

## Wygląd

```text
Cases
[ Co trzeba zrobić?                    ] [Dodaj]
( ) Teraz  (•) Do załatwienia  ( ) Długoterminowe

Teraz (2 z 5)
  Oddać raport
  Zadzwonić do banku
Do załatwienia (1)
  Umówić przegląd auta
Długoterminowe (0)
```

## Pliki

| Plik | Zmiana |
|------|--------|
| `src/domain/case.ts`, `src/domain/case.test.ts` | `toLocalDate`, `createCase`, `selectStage` |
| `src/storage/local.ts`, `src/storage/local.test.ts` | `subscribeCases` |
| `src/ui/useCases.ts` | nowy: stan spraw, dodawanie, odświeżanie |
| `src/ui/AddCase.tsx` | nowy: formularz i komunikaty o nieudanym dodaniu |
| `src/ui/CaseList.tsx` | nowy: jedno miejsce z nagłówkiem, liczbą i sprawami |
| `src/ui/LoadProblem.tsx` | nowy: komunikat o nieudanym odczycie i pobranie danych |
| `src/App.tsx`, `src/App.test.tsx`, `src/style.css` | złożenie ekranu, testy, wygląd |
| `PLAN.md` | reguły z „Do akceptacji” w D1 i D2, link do specyfikacji |
| `docs/tasks/T03-lista-i-dodawanie.md` | status |

Reszta pozostaje nietknięta. Bez nowych zależności.

## Interfejsy

```ts
// src/domain/case.ts: obecne eksporty bez zmian oraz
/** Dzień w strefie użytkownika, nie w UTC. */
export function toLocalDate(moment: Date): LocalDate;
/** Przycina spacje w title. Ustawia urgent: false, note: '', dueOn: null, closedAt: null, reviewOn z nextReview. */
export function createCase(input: { id: string; title: string; stage: Stage; now: Date }): Case;
/** Otwarte sprawy z jednego miejsca, w kolejności z D2. selectNow korzysta z tej funkcji. */
export function selectStage(cases: readonly Case[], stage: Stage): Case[];

// src/storage/local.ts
/** Woła onChange, gdy inna karta zmieni sprawy lub wyczyści dane. Zwraca funkcję, która kończy nasłuch. */
export function subscribeCases(onChange: () => void): () => void;

// src/ui/useCases.ts
export type AddResult =
  | { ok: true }
  | { ok: false; reason: 'empty' | 'now-full' | 'not-loaded' | 'invalid' | 'write-failed' };
export function useCases(): { loaded: LoadResult; add: (title: string, stage: Stage) => AddResult };
```

## Reguły

- **Dodanie czyta zapis od nowa.** `add` woła `loadCases()`, sprawdza limit na świeżej liście, dopisuje sprawę i woła `saveCases()`. Dzięki temu druga karta nie skasuje sprawy dodanej w pierwszej. Lista na ekranie zmienia się dopiero po udanym zapisie.
- **Nieudany odczyt podczas `add`** (także `protected` z `saveCases`) daje `not-loaded`, a `loaded` przyjmuje wynik nowego odczytu, więc pojawia się właściwy komunikat.
- **Data** pochodzi z zegara w chwili dodania, więc aplikacja otwarta przez północ zapisuje dobry dzień. W T03 nic na ekranie nie zależy od dzisiejszej daty, dlatego jej odświeżanie po powrocie do okna przechodzi do T05.
- **`id`** to `crypto.randomUUID()`. Działa na `localhost` i przez HTTPS, ale nie pod adresem `http://` innego komputera w sieci.
- **Formularz** jest na ekranie zawsze, żeby tekst nie zniknął. Przy nieudanym odczycie przycisk „Dodaj” jest nieaktywny. Po udanym dodaniu pole jest puste i ma fokus, a poprzedni komunikat znika.
- **Listy** nie pojawiają się przy nieudanym odczycie, bo „0” sugerowałoby, że spraw nie ma. „Nie masz jeszcze żadnych spraw.” widać tylko po udanym odczycie pustej listy.

### Komunikaty

Każdy ma `role="alert"`.

| Sytuacja | Tekst |
|----------|-------|
| `corrupt` | Nie udało się odczytać spraw, bo zapisane dane są uszkodzone. Aplikacja niczego nie zmieniła. Pobierz dane, żeby ich nie stracić. |
| `newer-version` | Te sprawy zapisała nowsza wersja Cases. Odśwież stronę. Jeśli to nie pomoże, pobierz dane. |
| `unavailable` | Przeglądarka blokuje zapis danych tej strony. Zezwól na dane witryny w ustawieniach i odśwież stronę. |
| `empty` | Wpisz, co trzeba zrobić. |
| `now-full` | „Teraz” jest pełne (limit 5). Wybierz inne miejsce. |
| `write-failed` | Nie udało się zapisać sprawy. Tekst został w polu. Możliwe, że w przeglądarce brakuje miejsca. |
| `invalid` | Nie udało się zapisać sprawy przez błąd aplikacji. Tekst został w polu. |

Przy `corrupt` i `newer-version` jest przycisk „Pobierz dane”. Zapisuje niezmienione `raw` przez `Blob` do pliku `cases-surowe-dane.txt`.

## Kroki

W każdym kroku najpierw test, który nie przechodzi, potem kod, na końcu commit.

- [ ] **1. Model.** Testy w `case.test.ts`:
  - `toLocalDate`: w strefie `Europe/Warsaw` chwila `2026-12-24T23:30:00.000Z` daje `'2026-12-25'`; w `America/New_York` chwila `2026-12-25T03:00:00.000Z` daje `'2026-12-24'`.
  - `createCase` z tytułem `'  Kupić bilety '` i miejscem `longterm` daje pełną sprawę: tytuł `'Kupić bilety'`, `createdAt` równe `now.toISOString()`, `reviewOn` 30 dni po dniu lokalnym.
  - `selectStage` zwraca tylko otwarte sprawy z podanego miejsca, w kolejności z D2.
- [ ] **2. Druga karta.** Testy w `local.test.ts`: zdarzenie `storage` z kluczem `cases.v1` i z kluczem `null` (wyczyszczenie danych) woła `onChange`; inny klucz i zdarzenie po zakończeniu nasłuchu nie wołają.
- [ ] **3. Listy.** Testy w `App.test.tsx`, na prawdziwym `localStorage` czyszczonym po każdym teście:
  - Pusty zapis: nagłówek, pusty stan i trzy listy z liczbą 0.
  - Zapisane sprawy są pod właściwym nagłówkiem, a zamkniętej nie widać.
  - Sześć spraw w „Teraz” jest widocznych w całości, z nagłówkiem „Teraz (6 z 5)”.
- [ ] **4. Dodawanie.**
  - Wysłanie formularza dodaje sprawę do „Do załatwienia”, zapisuje ją, czyści pole i zostawia w nim fokus.
  - Wybór „Długoterminowe” dodaje sprawę tam, a wybór wraca do „Do załatwienia”.
  - Same spacje: komunikat `empty`, zapis bez zmian.
  - Szósta sprawa w „Teraz”: komunikat `now-full`, tekst i wybór zostają, zapis bez zmian.
  - `setItem` rzuca `QuotaExceededError`: komunikat `write-failed`, tekst zostaje, sprawy nie ma na liście. Następna udana próba usuwa komunikat.
- [ ] **5. Problemy z odczytem i druga karta.**
  - `corrupt` i `newer-version`: komunikat, brak list, „Dodaj” nieaktywne. „Pobierz dane” przekazuje do `URL.createObjectURL` plik o treści równej `raw`, a zapis zostaje bez zmian.
  - `unavailable`: komunikat bez przycisku pobierania.
  - Sprawa zapisana przez inną kartę pojawia się po zdarzeniu `storage`, a rozpoczęty tekst zostaje w polu.
  - Sprawa zapisana przez inną kartę bez zdarzenia `storage` nie ginie po dodaniu następnej: w zapisie są obie.
  - Dane uszkodzone już po otwarciu: próba dodania pokazuje komunikat `corrupt`, tekst zostaje w polu, a uszkodzona treść jest nietknięta.
- [ ] **6. Wygląd i przeglądarka.** Style w `src/style.css`. Sprawdzenie w Chromium: dodanie, odświeżenie strony, dwie karty, pobranie danych, 320 px, jasny i ciemny motyw. Zrzuty ekranu trafiają do wątku.
- [ ] **7. Dokumenty i PR.** `PLAN.md`, lint, typecheck, testy, build, PR z raportem. Merguje Człowiek.

W tym repo sprawdzono, że działają: strefa przez `vi.stubEnv('TZ', …)`, zdarzenie `new StorageEvent('storage', { key })`, `crypto.randomUUID()` i `Blob.text()` w jsdom.

## Poza zakresem

- T04: edycja, przenoszenie, zamykanie, pilność, termin, notatka, pytanie, co odłożyć.
- T05: pasek „Do sprawdzenia” i odświeżanie dzisiejszej daty.
- T06: kopia, jej wczytanie i `navigator.storage.persist()`.

## Kryteria akceptacji

- [ ] Wszystkie testy z kroków 1–5 istnieją i przechodzą.
- [ ] Lint, typecheck, testy i build bez błędów, lokalnie i w CI.
- [ ] W Chromium dodana sprawa jest na liście po odświeżeniu strony i pojawia się w drugiej karcie bez odświeżania.
- [ ] Cały formularz działa z klawiatury, a pola i listy mają nazwy dla czytnika ekranu.
- [ ] Przy 320 px nic nie wymaga przewijania w bok, także bardzo długi tytuł bez spacji.
- [ ] `src/domain/` nie importuje Reacta ani `src/storage/` i nie czyta zegara.
- [ ] Zmienione są tylko pliki z tabeli.
- [ ] Człowiek dodał kilka spraw u siebie na Windows i ocenił wygodę.

## Na co uważać w review

- **Dwie karty:** świeży odczyt tuż przed zapisem zamyka prawie całe okno konfliktu. Zapis w obu kartach w tej samej milisekundzie nadal może zgubić jedną sprawę; przy jednej osobie to akceptujemy.
- **Kolejność w `add`:** lista na ekranie nie może wyprzedzić zapisu, bo pokazałaby sprawę, której nie ma.
