# T04: Edycja, przenoszenie i zamykanie spraw

**Status:** done (2026-12-24, PR 11) · **Gałąź:** `t04-edycja-i-zamykanie` · **Wykonawca:** Claude Code w trybie solo

## Cel

Każdą sprawę można poprawić, przenieść, zamknąć i przywrócić. Gdy „Teraz” jest pełne, aplikacja pyta, którą sprawę odłożyć.

## Kontekst

`PLAN.md`: D1–D4 i „Przypadki brzegowe”. Dziś sprawę można tylko dodać (`src/ui/useCases.ts`), a przy pełnym „Teraz” formularz odmawia.

## Do akceptacji

Plan tego nie rozstrzyga, a akceptacja specyfikacji to zatwierdza:

1. **Każda sprawa ma przyciski „Edytuj” i „Zamknij”.** „Edytuj” otwiera okno z treścią, miejscem, pilnością, terminem i notatką. Przeniesienie to zmiana miejsca w tym oknie. „Anuluj” i Esc odrzucają zmiany bez pytania.
2. **„Zamknij” działa od razu, bez potwierdzenia.** Pojawia się komunikat z przyciskiem „Cofnij”.
3. **Zamknięte sprawy są na dole, w zwiniętej sekcji „Zamknięte (N)”**, od ostatnio zamkniętej, z przyciskiem „Przywróć”. Trwałego usuwania nie ma.
4. **Przywrócona sprawa wraca na swoje miejsce.** Jeśli to „Teraz” i jest pełne, trafia do „Do załatwienia”, a komunikat o tym mówi. To jedyny wyjątek od pytania z D2: „Cofnij” ma działać jednym kliknięciem.
5. **Zapisana zmiana liczy się jak przegląd.** Edycja, przeniesienie, odłożenie i przywrócenie ustawiają `reviewOn` od dziś według miejsca, w którym sprawa jest po zmianie. Zapis bez zmian i zamknięcie nie ruszają tej daty.
6. **Na liście widać pod treścią:** „Pilne”, „Termin: 15.01.2027” i początek notatki w jednej linii. Wyróżnienie spraw po terminie dojdzie w T05 razem z dzisiejszą datą.

## Wygląd

```text
Zamknięto „Zadzwonić do banku”. [Cofnij]

Teraz (1 z 5)
  Oddać raport                       [Edytuj] [Zamknij]
  Pilne · Termin: 15.01.2027 · Wersja dla szefa i…
Do załatwienia (0)
Długoterminowe (0)
> Zamknięte (1)

Okno „Edycja sprawy”
  Treść    [ Oddać raport            ]
  Miejsce  (•) Teraz  ( ) Do załatwienia  ( ) Długoterminowe
  [x] Pilne
  Termin   [ 15.01.2027 ]
  Notatka  [ Wersja dla szefa i…     ]
  [Zapisz] [Anuluj]

Pytanie, w oknie edycji i przy szybkim dodawaniu
  „Teraz” jest pełne (limit 5). Którą sprawę odłożyć do „Do załatwienia”?
  [Raport] [Bank] [Auto] [Lekarz] [Podatki]
```

## Pliki

| Plik | Zmiana |
|------|--------|
| `src/domain/case.ts`, `src/domain/case.test.ts` | funkcje z „Interfejsów” |
| `src/ui/useCases.ts` | `edit`, `close`, `reopen`, odkładanie przy `add`, wspólny świeży odczyt |
| `src/ui/AddCase.tsx` | pytanie, którą sprawę odłożyć |
| `src/ui/CaseList.tsx` | przyciski, pilność, termin, notatka |
| `src/ui/EditCase.tsx` | nowy: okno edycji (`<dialog>`) |
| `src/ui/StageField.tsx` | nowy: wybór miejsca, wspólny dla dodawania i edycji |
| `src/ui/PostponeQuestion.tsx` | nowy: pytanie, wspólne dla dodawania i edycji |
| `src/ui/ClosedCases.tsx` | nowy: sekcja „Zamknięte” |
| `src/ui/Notice.tsx` | nowy: komunikat po zamknięciu i przywróceniu |
| `src/App.tsx`, `src/App.test.tsx`, `src/style.css` | złożenie ekranu, dostosowanie obecnych testów, wygląd |
| `src/App.changes.test.tsx` | nowy: testy ekranu z kroków 2–5 |
| `src/test/helpers.ts` | nowy: `make` i `titlesUnder` przeniesione z `App.test.tsx` |
| `src/test/setup.ts` | atrapa `showModal` i `close`, bo jsdom ich nie ma |
| `PLAN.md` | reguły z „Do akceptacji” w D1–D3, link do specyfikacji |
| `docs/tasks/T04-edycja-i-zamykanie.md` | status |

Reszta pozostaje nietknięta, także `src/storage/`: format danych się nie zmienia. Bez nowych zależności.

## Interfejsy

```ts
// src/domain/case.ts: obecne eksporty bez zmian oraz
export type CaseDraft = Pick<Case, 'title' | 'note' | 'stage' | 'urgent' | 'dueOn'>;
/** Nakłada na current tylko pola, które w draft różnią się od before. Przycina title. Bez różnic zwraca ten sam obiekt current. */
export function editCase(current: Case, before: Case, draft: CaseDraft, today: LocalDate): Case;
export function closeCase(item: Case, now: Date): Case;
/** Otwiera sprawę na jej miejscu, a przy pełnym „Teraz” w 'todo'. */
export function reopenCase(cases: readonly Case[], item: Case, today: LocalDate): Case;
/** Zamknięte sprawy, od ostatnio zamkniętej. */
export function selectClosed(cases: readonly Case[]): Case[];
/** Lista gotowa na jeszcze jedną sprawę w „Teraz” albo null, gdy trzeba zapytać, którą odłożyć. */
export function makeRoomInNow(cases: readonly Case[], postponeId: string | null, today: LocalDate): Case[] | null;

// src/ui/useCases.ts
export type ChangeProblem = 'empty' | 'now-full' | 'gone' | 'not-loaded' | 'invalid' | 'write-failed';
export type ChangeResult = { ok: true } | { ok: false; reason: ChangeProblem };
export type ReopenResult = { ok: true; stage: Stage } | { ok: false; reason: ChangeProblem };
export function useCases(): {
  loaded: LoadResult;
  add: (title: string, stage: Stage, postponeId: string | null) => ChangeResult;
  edit: (before: Case, draft: CaseDraft, postponeId: string | null) => ChangeResult;
  close: (id: string) => ChangeResult;
  reopen: (id: string) => ReopenResult;
};
```

`ChangeResult` zastępuje `AddResult`.

## Reguły

### Zapis

- **Każda zmiana czyta zapis od nowa**, tak jak dziś `add`: `loadCases()`, zmiana na świeżej liście, `saveCases()`, a dopiero potem ekran. Odłożenie jednej sprawy i zapis drugiej to jeden `saveCases()`, więc nie wykona się połowa.
- **Edycja zapisuje tylko zmienione pola.** Jeśli druga karta zmieniła w tym czasie termin, a ta tylko notatkę, zostają obie zmiany. Gdy obie zmieniły to samo pole, wygrywa późniejszy zapis.
- **`gone`**: sprawy nie ma w świeżym odczycie albo druga karta już ją zamknęła (przy `edit` i `close`) lub otworzyła (przy `reopen`).

### Limit w „Teraz”

- Pytanie pojawia się tylko wtedy, gdy sprawa **wchodzi** do „Teraz”: przy dodaniu lub przeniesieniu. Edycja sprawy, która już tam jest, nigdy nie pyta, także przy nadmiarze.
- Przyciski to sprawy ze świeżego „Teraz”, w kolejności z D2. Kliknięcie odkłada wybraną i od razu zapisuje całość.
- `makeRoomInNow` odkłada `postponeId`, jeśli to otwarta sprawa z „Teraz”, i zwraca listę. Przy nadmiarze wystarczy odłożyć jedną, bo liczba spraw wtedy nie rośnie. Jeśli `postponeId` tam już nie ma, a miejsca nadal brak, wynikiem jest `null` i pytanie pojawia się znów z aktualną listą.
- Wybranie innego miejsca chowa pytanie. Wpisany tekst zostaje.
- Przyciski pytania mają `type="submit"` i stoją w formularzu za „Dodaj” lub „Zapisz”. Dzięki temu Enter w polu nie odkłada przypadkowej sprawy, a przeglądarka sprawdza termin także przy odkładaniu.

### Okno edycji

- `<dialog>` otwarte przez `showModal()` jest w `App`, poza listami. Zmiana z drugiej karty odświeża listy, a rozpoczęta edycja zostaje, także gdy sprawa zniknęła lub zapis jest uszkodzony.
- Termin to `<input type="date" min="2000-01-01" max="9999-12-31">`. Puste pole daje `null`. Data z przeszłości jest dozwolona. Niepełną datę i rok 0026 zatrzymuje sama przeglądarka.
- Po zapisie, anulowaniu i przywróceniu fokus jest na „Edytuj” tej sprawy, a jeśli jej nie ma na liście, na nagłówku „Cases”. Po zamknięciu fokus jest na komunikacie, nie na „Cofnij”, żeby drugi Enter nie cofnął zamknięcia.

### Ekran

- „Edytuj”, „Zamknij” i „Przywróć” mają w nazwie dla czytnika ekranu treść sprawy, np. „Edytuj: Oddać raport”.
- Pilność jest napisana słowem, nie tylko kolorem. Datę składamy z tekstu `RRRR-MM-DD`, bez `Date`, żeby strefa jej nie przesunęła.
- Komunikat zostaje do następnej udanej zmiany i nie znika sam po czasie.
- Gdy nie ma otwartych spraw, a są zamknięte, widać „Nie masz otwartych spraw.”. Sekcja „Zamknięte” pojawia się od pierwszej zamkniętej sprawy.

### Komunikaty

Zwykłe mają `role="status"`, problemy `role="alert"`.

| Sytuacja | Tekst |
|----------|-------|
| zamknięto | Zamknięto „{treść}”. |
| przywrócono | Przywrócono „{treść}” do „{miejsce}”. |
| przywrócono przy pełnym „Teraz” | „Teraz” jest pełne, więc „{treść}” jest teraz w „Do załatwienia”. |
| `now-full` | „Teraz” jest pełne (limit 5). Którą sprawę odłożyć do „Do załatwienia”? |
| edycja: `empty` | Wpisz treść sprawy. |
| edycja: `gone` | Tej sprawy nie ma już wśród otwartych. Zmiany są nadal w tym oknie, więc możesz je skopiować. |
| edycja: `not-loaded` | Nie udało się odczytać spraw, więc nic nie zapisano. Skopiuj zmiany i zamknij to okno, żeby zobaczyć przyczynę. |
| edycja: `write-failed` | Nie udało się zapisać zmian. Są nadal w tym oknie. Możliwe, że w przeglądarce brakuje miejsca. |
| edycja: `invalid` | Nie udało się zapisać zmian przez błąd aplikacji. Są nadal w tym oknie. |
| zamykanie i przywracanie: `gone` | Ta sprawa zmieniła się w innej karcie. Lista jest już aktualna. |
| zamykanie i przywracanie: `write-failed`, `invalid` | Nie udało się zapisać zmiany. Sprawa zostaje tam, gdzie była. |

Komunikaty dodawania z T03 zostają bez zmian, poza `now-full`. Przy `not-loaded` zamykanie i przywracanie nie dodają własnego tekstu, bo przyczynę pokazuje `LoadProblem`.

## Kroki

W każdym kroku najpierw test, który nie przechodzi, potem kod, na końcu commit.

- [ ] **1. Model.** Testy w `case.test.ts`, dziś to `2026-12-24`:
  - `editCase` bez różnic zwraca ten sam obiekt. Zmiana notatki sprawy `longterm` daje `reviewOn` `2027-01-23`, a przeniesienie z `longterm` do `todo` daje `2026-12-31`.
  - `editCase` ze zmienioną tylko notatką zachowuje termin, który w `current` jest inny niż w `before`. Tytuł jest przycięty.
  - `closeCase` ustawia `closedAt` z `now.toISOString()` i nic więcej.
  - `reopenCase`: `longterm` wraca do `longterm` z nowym `reviewOn`; `now` wraca do `now` przy 4 sprawach, a przy 5 trafia do `todo`.
  - `selectClosed` zwraca tylko zamknięte, od najnowszej.
  - `makeRoomInNow`: 4 sprawy → lista bez zmian; 5 bez wyboru → `null`; 5 z wyborem → wybrana w `todo` z `reviewOn` `2026-12-31`; 5 z nieznanym, zamkniętym lub leżącym poza „Teraz” `postponeId` → `null`; 6 z wyborem → 5 w „Teraz”.
- [ ] **2. Lista i edycja.**
  - Pilność, termin `15.01.2027` i notatka są widoczne przy sprawie. Sprawa bez nich ma samą treść.
  - Okno pokazuje obecne wartości. Zmiana wszystkich pięciu pól jest na liście i w zapisie. Wyczyszczony termin zapisuje się jako `null`.
  - „Anuluj” niczego nie zapisuje, a ponowne otwarcie pokazuje wartości z zapisu. Pusta treść daje komunikat `empty`.
  - `setItem` rzuca `QuotaExceededError`: komunikat, okno i wpisane wartości zostają, zapis bez zmian.
- [ ] **3. Pełne „Teraz”.**
  - Szybkie dodanie szóstej sprawy pokazuje pytanie z pięcioma sprawami i nic nie zapisuje. Wybór jednej odkłada ją, dodaje nową i czyści pole.
  - To samo przy przeniesieniu w oknie edycji. Zmiana miejsca chowa pytanie.
  - Edycja notatki sprawy z pełnego „Teraz” zapisuje się bez pytania.
  - Druga karta zamknęła wybraną sprawę i dodała inną: pytanie pojawia się z nową listą, nic nie zapisano.
- [ ] **4. Zamykanie i przywracanie.**
  - „Zamknij” usuwa sprawę z listy, pokazuje komunikat i sekcję „Zamknięte (1)”. „Cofnij” przywraca ją na miejsce.
  - „Przywróć” z sekcji działa tak samo. Przy pełnym „Teraz” sprawa jest w „Do załatwienia”, a komunikat o tym mówi.
  - Po zamknięciu ostatniej sprawy widać „Nie masz otwartych spraw.”.
  - Nieudany zapis przy zamykaniu: komunikat, a sprawa zostaje na liście.
- [ ] **5. Dwie karty.** Druga karta zapisuje bez zdarzenia `storage`, chyba że napisano inaczej:
  - Druga karta dodała sprawę: edycja, zamknięcie i przywrócenie jej nie kasują.
  - Druga karta zmieniła termin, a ta notatkę: w zapisie są obie zmiany.
  - Druga karta zamknęła edytowaną sprawę i przyszło zdarzenie `storage`: okno zostaje z tekstem, a zapis daje `gone`.
  - Zapis uszkodzony w trakcie edycji: komunikat `not-loaded`, tekst zostaje, uszkodzona treść jest nietknięta.
- [ ] **6. Wygląd i przeglądarka.** Sprawdzenie w Chromium: edycja, pytanie, zamknięcie i cofnięcie, dwie karty, sama klawiatura z Esc i Enter, niepełna data, 320 px, jasny i ciemny motyw. Zrzuty ekranu trafiają do wątku.
- [ ] **7. Dokumenty i PR.** `PLAN.md`, lint, typecheck, testy, build, PR z raportem. Merguje Człowiek.

W tym repo sprawdzono: jsdom nie ma `showModal()`, przekazuje kliknięty przycisk jako `submitter` i blokuje wysłanie przy dacie spoza `min`. W Chromium Enter w polu używa pierwszego przycisku formularza, niepełna data blokuje wysłanie, a Esc zamyka okno i zwraca fokus.

## Poza zakresem

- T05: pasek „Do sprawdzenia”, wyróżnienie spraw po terminie, odświeżanie dzisiejszej daty.
- T06: kopia i jej wczytanie. Do tego czasu aplikacja nadal jest do wypróbowania, a nie na prawdziwe sprawy.
- Trwałe usuwanie, ręczna kolejność, przeciąganie i wyszukiwanie. Nie są zaplanowane.

## Kryteria akceptacji

- [ ] Wszystkie testy z kroków 1–5 istnieją i przechodzą.
- [ ] Lint, typecheck, testy i build bez błędów, lokalnie i w CI.
- [ ] W Chromium zmiany, zamknięcie i przywrócenie są widoczne po odświeżeniu strony i w drugiej karcie.
- [ ] Wszystko działa z klawiatury, a fokus po każdej czynności jest tam, gdzie mówią „Reguły”.
- [ ] Przy 320 px nic nie wymaga przewijania w bok, także okno edycji i długi tytuł bez spacji.
- [ ] `src/domain/` nie importuje Reacta ani `src/storage/` i nie czyta zegara.
- [ ] Zmienione są tylko pliki z tabeli.
- [ ] Człowiek edytował, przeniósł i zamknął kilka spraw u siebie na Windows i ocenił wygodę.

## Na co uważać w review

- **Odkładanie i zapis razem:** dwa osobne `saveCases()` mogłyby odłożyć sprawę, a nowej nie zapisać.
- **`before` w edycji:** to sprawa z chwili otwarcia okna. Porównanie ze świeżym odczytem cofnęłoby zmiany z drugiej karty.
- **Atrapa `<dialog>`:** testy w jsdom nie sprawdzają fokusu ani Esc, dlatego robi to krok 6 w prawdziwej przeglądarce.
