# T06: Kopia zapasowa spraw

**Status:** done (2026-12-24, PR 17) · **Gałąź:** `t06-kopia-json` · **Wykonawca:** Claude Code w trybie solo

## Cel

Sprawy da się pobrać do pliku i wczytać z powrotem, także wtedy, gdy dane w przeglądarce są uszkodzone. Aplikacja przypomina o kopii. Po tym zadaniu Cases nadaje się do codziennego używania.

## Kontekst

`PLAN.md`: D4 i „Przypadki brzegowe”. Kontrola pliku to gotowe `parseCases` (`src/storage/format.ts`). `saveCases` (`src/storage/local.ts`) celowo odmawia nadpisania danych, których nie rozumie, i to się nie zmienia: kopia dostaje osobną funkcję.

## Do akceptacji

Plan tego nie rozstrzyga, a akceptacja specyfikacji to zatwierdza:

1. **Wczytanie kopii zastępuje wszystko, a przed potwierdzeniem widać, co zniknie.** Okno podaje liczbę spraw w kopii i w aplikacji oraz ile obecnych spraw nie ma w kopii. Można z niego od razu pobrać obecne sprawy.
2. **Wczytanie da się cofnąć.** Komunikat ma „Cofnij”, które przywraca poprzednie dane co do znaku. Działa do następnej czynności, zamknięcia lub odświeżenia strony.
3. **Dane uszkodzone lub z nowszej wersji zastępuje się tym samym oknem.** Ostrzega ono wtedy, że obecnych spraw nie da się policzyć, i proponuje ich pobranie. Pobranie nie jest wymagane.
4. **Data ostatniej kopii leży pod osobnym kluczem `cases.lastBackup`.** Format spraw się nie zmienia. Data oznacza kliknięcie „Pobierz kopię”, bo przeglądarka nie mówi stronie, czy plik naprawdę się zapisał. Wczytanie kopii też ją ustawia: w tej chwili plik i aplikacja mają to samo.
5. **Pierwsze przypomnienie przychodzi po 7 dniach od najstarszej sprawy, a kolejne, gdy kopia ma ponad 30 dni.** D4 mówi tylko o 30 dniach. Bez żadnej kopii miesiąc to za długo.
6. **O trwały zapis aplikacja prosi po pobraniu i po wczytaniu kopii.** Chrome, Edge i Safari [decydują same, a Firefox pokazuje pytanie](https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), które przy starcie strony byłoby niezrozumiałe. Odmowa to jedno spokojne zdanie przy kopii, a nie błąd.

## Wygląd

```text
Na górze, pod komunikatem, tylko gdy trzeba:
  Ostatnia kopia spraw ma ponad 30 dni.  [Pobierz kopię teraz]

Na samym dole, zawsze:
Kopia zapasowa
  Ostatnia kopia: 24.12.2026
  Przeglądarka może usunąć dane tej strony, na przykład gdy zabraknie miejsca. Kopia przed tym chroni.
  [Pobierz kopię] [Wczytaj kopię]

Okno po wybraniu pliku:
  Wczytać kopię?
  Plik: cases-kopia-2026-12-24.json, zapisany 24.12.2026
  W kopii: 12 spraw, w tym 3 zamknięte
  W aplikacji: 14 spraw, w tym 3 zamknięte
  Kopia zastąpi wszystkie obecne sprawy. 2 z nich nie ma w kopii, więc znikną.
  [Pobierz obecne sprawy]
  [Zastąp sprawy kopią] [Anuluj]
```

## Pliki

| Plik | Zmiana |
|------|--------|
| `src/domain/backup.ts`, `src/domain/backup.test.ts` | nowe: kiedy przypominać |
| `src/storage/format.ts`, `src/storage/format.test.ts` | odczyt i zapis kopii z `exportedAt` |
| `src/storage/local.ts`, `src/storage/local.test.ts` | zastąpienie danych, cofnięcie, data kopii |
| `src/storage/persist.ts`, `src/storage/persist.test.ts` | nowe: trwały zapis |
| `src/ui/download.ts` | nowy: pobieranie pliku, przeniesione z `LoadProblem.tsx` |
| `src/ui/useCases.ts` | pobranie, wczytanie i cofnięcie |
| `src/ui/Backup.tsx` | nowy: sekcja na dole i przypomnienie |
| `src/ui/RestoreQuestion.tsx` | nowy: okno z pytaniem |
| `src/ui/LoadProblem.tsx` | wspólne pobieranie, wzmianka o wczytaniu kopii |
| `src/ui/Notice.tsx` | komunikaty o kopii, „Cofnij” |
| `src/App.tsx`, `src/style.css` | złożenie ekranu, wygląd |
| `src/App.backup.test.tsx` | nowy: testy ekranu |
| `src/App.test.tsx` | tylko treść komunikatów z `LoadProblem` |
| `.gitignore` | `cases-surowe-dane*.txt`. Wzór `cases-kopia-*.json` już tam jest |
| `PLAN.md` | reguły z „Do akceptacji” w D4, link do specyfikacji |
| `docs/tasks/T06-kopia-json.md` | status |

Bez nowych zależności.

## Interfejsy

```ts
// src/domain/backup.ts
export const BACKUP_MAX_AGE_DAYS = 30;
export const FIRST_BACKUP_AFTER_DAYS = 7;
export type BackupReminder = 'none' | 'never' | 'old';
export function backupReminder(cases: readonly Case[], lastBackup: LocalDate | null, today: LocalDate): BackupReminder;

// src/storage/format.ts: obecne eksporty bez zmian oraz
export type BackupResult =
  | { ok: true; cases: Case[]; exportedAt: string | null }
  | { ok: false; reason: 'corrupt' | 'newer-version' };
export function parseBackup(text: string): BackupResult;
export function serializeBackup(cases: readonly Case[], exportedAt: string): string;

// src/storage/local.ts: obecne eksporty bez zmian oraz
export const BACKUP_KEY = 'cases.lastBackup';
/** Surowa treść spod STORAGE_KEY. null = brak klucza. */
export type RawText = { ok: true; text: string | null } | { ok: false };
export function readRaw(): RawText;
export type SwapResult =
  | { ok: true; previous: string | null; written: string | null }
  | { ok: false; reason: 'changed' | 'invalid' | 'write-failed' };
/** Świadome zastąpienie, także danych, których nie rozumiemy. expected = treść, którą widział użytkownik. */
export function replaceCases(cases: readonly Case[], expected: string | null): SwapResult;
/** Cofnięcie: przywraca previous, o ile pod kluczem nadal jest written. */
export function undoReplace(previous: string | null, written: string | null): SwapResult;
/** Znacznik toISOString() albo null, także gdy wartość jest zła lub dostęp zablokowany. */
export function loadLastBackup(): string | null;
/** null usuwa datę. Nigdy nie rzuca: brak daty daje najwyżej zbędne przypomnienie. */
export function saveLastBackup(exportedAt: string | null): void;

// src/storage/persist.ts: nigdy nie rzucają; brak API lub błąd = false
export function isPersisted(): Promise<boolean>;
export function requestPersistence(): Promise<boolean>;

// src/ui/download.ts
export function downloadText(name: string, text: string, type: string): void;
```

## Reguły

### Pobranie

- Treść powstaje ze świeżego odczytu, a nie z ekranu. Gdy odczyt się nie uda, nic się nie pobiera, a ekran pokazuje przyczynę.
- Plik: `cases-kopia-RRRR-MM-DD.json` z dzisiejszą datą lokalną, zawartość `{ "schemaVersion": 1, "exportedAt": "…", "cases": [...] }`, wszystkie sprawy, także zamknięte.
- Gdy nie ma żadnej sprawy albo dane są nieczytelne, „Pobierz kopię” jest nieaktywne. „Wczytaj kopię” jest nieaktywne tylko przy zablokowanym zapisie (`unavailable`).

### Sprawdzenie pliku

- Reguły jak w T02, plus: brak `exportedAt` jest poprawny (okno pomija datę), a zła wartość to `corrupt`. Dzięki temu da się wczytać ręcznie naprawione „surowe dane”.
- Plik większy niż 10 MB jest odrzucany przed odczytem. Wybór plików podpowiada `.json` i `.txt`.
- Zły plik daje komunikat, bez okna i bez zmiany danych. Ten sam plik można wybrać ponownie.
- Zero spraw w kopii i więcej niż 5 w „Teraz” są poprawne. Daty przeglądu zostają takie jak w pliku.

### Zastąpienie

- Okno pamięta surową treść, dla której policzyło sprawy. Jeśli do chwili kliknięcia inna karta ją zmieni, `replaceCases` zwraca `changed`, nic nie zapisuje, a okno zostaje z nowymi liczbami i prośbą o ponowne potwierdzenie.
- Obecne sprawy porównujemy z kopią po `id`. Zdanie o znikających sprawach jest tylko wtedy, gdy jakieś znikną.
- `replaceCases` przepuszcza przez `parseCases` to, co ma zapisać, i robi jeden `setItem`. Przy błędzie poprzednie dane zostają.
- Przy danych nieczytelnych zamiast liczby w aplikacji jest: „Obecnych danych nie da się odczytać. Najpierw je pobierz, jeśli mogą się przydać.”, a przycisk to „Pobierz obecne dane” i zapisuje surową treść. Przy nowszej wersji okno radzi też najpierw odświeżyć stronę.
- „Cofnij” przywraca dane i poprzednią datę kopii. Gdy dane w międzyczasie zmieniła inna karta, odmawia.
- „Anuluj” i Esc niczego nie zmieniają, a fokus wraca na „Wczytaj kopię”. Po wczytaniu, cofnięciu i problemie poza oknem fokus jest na komunikacie.

### Przypomnienie

| Sytuacja | Wynik |
|----------|-------|
| brak spraw | `none` |
| brak kopii, najstarsza sprawa (także zamknięta) ma mniej niż 7 dni | `none` |
| brak kopii, najstarsza sprawa ma 7 dni lub więcej | `never` |
| kopia sprzed 30 dni | `none` |
| kopia sprzed 31 dni | `old` |
| data kopii z przyszłości | jak brak kopii |

Przypomnienie nie blokuje pracy i nie ma przycisku ukrywania: znika po pobraniu kopii. Druga karta odświeża je po zdarzeniu `storage` dla `cases.lastBackup`.

### Trwały zapis

Przy starcie aplikacja tylko sprawdza `navigator.storage.persisted()`. Gdy zapis jest trwały, zdanie w sekcji brzmi: „Przeglądarka nie usunie tych danych sama.” W pozostałych przypadkach jest zdanie z „Wyglądu”.

### Komunikaty

| Sytuacja | Tekst |
|----------|-------|
| pobrano | Kopia trafiła do pobierania: {plik}. Sprawdź, czy jest w folderze z pobranymi plikami. |
| wczytano | Wczytano kopię. Liczba spraw: {n}. [Cofnij] |
| cofnięto | Cofnięto wczytanie kopii. Poprzednie dane wróciły. |
| cofnięcie odrzucone | Sprawy zmieniły się w innej karcie, więc nie cofnięto wczytania. |
| zły plik | Ten plik nie jest poprawną kopią Cases. Obecne dane zostają bez zmian. |
| nowsza wersja | Tę kopię zapisała nowsza wersja Cases. Odśwież stronę i spróbuj ponownie. Obecne dane zostają bez zmian. |
| plik nie dał się odczytać | Nie udało się odczytać pliku. Obecne dane zostają bez zmian. |
| nieudany zapis | Nie udało się wczytać kopii. Obecne dane zostają bez zmian. Możliwe, że w przeglądarce brakuje miejsca. |
| sekcja na dole, brak daty kopii | Nie masz jeszcze kopii. |
| przypomnienie `never` | Nie masz jeszcze kopii spraw. |
| przypomnienie `old` | Ostatnia kopia spraw ma ponad 30 dni. |

## Kroki

W każdym kroku najpierw test, który nie przechodzi, potem kod, na końcu commit.

- [ ] **1. Przypomnienie.** `backup.test.ts`: każdy wiersz tabeli, z dniami granicznymi 6/7 i 30/31.
- [ ] **2. Format kopii.** `format.test.ts`:
  - `parseBackup(serializeBackup(cases, t))` zwraca te same sprawy i `t`, także z polskimi znakami, zamknięciem i terminem.
  - Brak `exportedAt` daje `null`. `exportedAt` równe `''`, `5` i `'2026-12-24'` daje `corrupt`.
  - `schemaVersion: 2` daje `newer-version`, a jedna zła sprawa daje `corrupt`.
- [ ] **3. Zastąpienie i cofnięcie.** `local.test.ts`:
  - `replaceCases` zastępuje dane poprawne, uszkodzone, z nowszej wersji i brak klucza. `undoReplace` przywraca identyczny tekst, a brak klucza przywraca jako brak klucza.
  - Inna treść niż `expected` lub `written` daje `changed`, powtórzone `id` daje `invalid`, a `QuotaExceededError` i `SecurityError` dają `write-failed`. W każdym z tych przypadków treść pod kluczem jest identyczna jak przed próbą.
  - `saveCases` nadal zwraca `protected`: obecne testy zostają bez zmian.
  - Data kopii: zapis i odczyt, zła wartość daje `null`, zablokowany dostęp nie rzuca. Zdarzenie `storage` dla `BACKUP_KEY` woła `onChange`.
- [ ] **4. Trwały zapis.** `persist.test.ts`: zgoda, odmowa, brak `navigator.storage` i odrzucona obietnica.
- [ ] **5. Pobranie i przypomnienie na ekranie.** `App.backup.test.tsx`:
  - Pobrany plik ma właściwą nazwę i po `parseBackup` zawiera wszystkie sprawy, także dodaną w innej karcie bez zdarzenia `storage`.
  - Po pobraniu znika przypomnienie i zmienia się „Ostatnia kopia”. Bez spraw i przy uszkodzonych danych przycisk jest nieaktywny.
- [ ] **6. Wczytanie na ekranie.**
  - Samo wybranie pliku i „Anuluj” niczego nie zapisują. Okno podaje liczby i sprawy, które znikną.
  - Potwierdzenie zastępuje dane, a „Cofnij” przywraca dane i datę kopii.
  - Zły plik, nowsza wersja, plik ponad 10 MB i nieudany zapis: właściwy komunikat, dane bez zmian.
  - Uszkodzone dane: okno, pobranie surowej treści, zastąpienie, po nim zwykły ekran z listami. „Cofnij” przywraca uszkodzoną treść i komunikat o problemie.
  - Zmiana w innej karcie przy otwartym oknie: nowe liczby i drugie potwierdzenie.
- [ ] **7. Przeglądarka.** Chromium na zbudowanej aplikacji: prawdziwe pobranie i wczytanie tego samego pliku, plik z BOM, 500 spraw, klawiatura, 320 px, oba motywy. Zrzuty ekranu trafiają do wątku.
- [ ] **8. Dokumenty i PR.** `PLAN.md`, lint, typecheck, testy, build, PR z raportem i próbą dla Człowieka.

## Próba Człowieka przed merge

Prawdziwe dane zostają nietknięte. `npm run dev` działa pod `localhost:5173`, a `npm run preview` pod `localhost:4173`, a przeglądarka trzyma dane każdego z tych adresów osobno. Otwieraj dokładnie adres, który wypisze komenda, i sprawdź numer portu.

1. Na gałęzi `t06-kopia-json`: `npm ci`, potem `npm run dev`. Pod `5173` kliknij **tylko** „Pobierz kopię”. Zatrzymaj serwer.
2. `npm run build`, potem `npm run preview`. Pod `4173` lista jest pusta. Wczytaj pobrany plik i porównaj sprawy.
3. Dodaj sprawę i wczytaj ten sam plik. Okno ma powiedzieć, że 1 sprawa zniknie. Potwierdź, a potem kliknij „Cofnij”: sprawa wraca.
4. W Notatniku usuń kilka znaków z **kopii pliku** i ją wczytaj. Ma być odmowa, a sprawy zostają.
5. Pod `4173` otwórz konsolę (F12), wpisz `localStorage.setItem('cases.v1', 'zepsute')` i odśwież stronę. Wczytaj dobry plik: sprawy wracają.

Merge dopiero, gdy wszystkie pięć kroków się zgadza.

## Poza zakresem

- Łączenie kopii z obecnymi sprawami, automatyczne kopie, chmura, szyfrowanie. Plik jest zwykłym tekstem, więc każdy, kto go ma, przeczyta sprawy.
- T07: publikacja. Nowy adres zacznie z pustą listą, a sprawy przeniesie się właśnie tą kopią.

## Kryteria akceptacji

- [ ] Wszystkie testy z kroków 1–6 istnieją i przechodzą.
- [ ] Lint, typecheck, testy i build bez błędów, lokalnie i w CI.
- [ ] Żadna ścieżka poza potwierdzeniem w oknie i „Cofnij” nie nadpisuje danych, których aplikacja nie rozumie.
- [ ] Plik pobrany w Chromium po wczytaniu daje identyczne sprawy.
- [ ] Pobranie i wczytanie działają z klawiatury, a przy 320 px nic nie wymaga przewijania w bok.
- [ ] `src/domain/` nie importuje Reacta ani `src/storage/` i nie czyta zegara.
- [ ] Zmienione są tylko pliki z tabeli.
- [ ] Człowiek przeszedł próbę na Windows.

## Na co uważać w review

- **`replaceCases` omija ochronę z `saveCases`.** Może ją wołać tylko potwierdzenie w oknie.
- **Odczyt pliku jest asynchroniczny.** Obecne dane do porównania czytamy po odczycie pliku, a nie przed nim.
- **`written` musi być dokładnie tym tekstem, który trafił do `setItem`.** Inaczej „Cofnij” zawsze odmówi.
