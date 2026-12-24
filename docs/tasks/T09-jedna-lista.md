# T09: Jedna lista ze znacznikiem miejsca

**Status:** done (2026-12-24, PR 26) · **Gałąź:** `t09-jedna-lista` · **Wykonawca:** Claude Code w trybie solo

## Cel

Lista spraw nie zajmuje ekranu pustymi sekcjami. Wszystkie otwarte sprawy są na jednej liście, a miejsce (`Teraz`, `Do załatwienia`, `Długoterminowe`) widać na małym znaczniku przy każdej z nich.

## Kontekst

`PLAN.md`: D1, D2 i D3. Dziś `src/App.tsx` rysuje trzy sekcje zawsze, także puste.

Część prośby Człowieka już działa i ma zostać bez zmian:

- wybór miejsca przy dodawaniu i w oknie „Edytuj” (`StageField`),
- limit 5 spraw w „Teraz” z pytaniem, którą odłożyć (`PostponeQuestion`),
- kopia JSON w formacie `schemaVersion: 1`.

Prototyp i zrzuty przed i po są w plikach projektu: `cases/t09/`.

## Do akceptacji

1. **Jedna lista „Sprawy (6)” zamiast trzech sekcji.** Bez otwartych spraw nie ma ani nagłówka, ani listy, tylko obecny komunikat.
2. **Kolejność jak dziś:** najpierw „Teraz”, potem „Do załatwienia”, na końcu „Długoterminowe”. W każdym miejscu obowiązuje D2: pilne, najbliższy termin, najstarsze. Pilna sprawa długoterminowa nie wyprzedza więc spraw z „Teraz”.
3. **Znacznik miejsca ma każda sprawa**, także „Do załatwienia”. Brak znacznika trzeba by zgadywać.
4. **Zajętość limitu to mały napis „Teraz: 2 z 5”** obok nagłówka. Znika, gdy w „Teraz” nic nie ma.
5. **Po dodaniu sprawy wybór nadal wraca do „Do załatwienia”** (D1). „Zachowaj wybór” rozumiemy jako zachowanie przełącznika, a nie zapamiętanie ostatniego miejsca. Zapamiętane „Teraz” szybko zapełniałoby limit.

## Wygląd

```text
Sprawy (3)                        Teraz: 1 z 5
  Raport roczny
  [Teraz] Pilne · Termin: 15.01.2027 · Dla szefa
  (Edytuj) (Zamknij)
  ------------------------------------------
  Umówić dentystę
  [Do załatwienia]
  (Edytuj) (Zamknij)
  ------------------------------------------
  Nauczyć się hiszpańskiego
  [Długoterminowe]
  (Edytuj) (Zamknij)
```

Pomiar w prototypie przy 360 px, od formularza do „Kopii zapasowej”:

| Dane | Dziś | Po zmianie |
|------|------|------------|
| jedna sprawa długoterminowa | 427 px | 335 px |
| sześć spraw, po dwie w każdym miejscu | 1009 px | 989 px |

Zysk jest duży, gdy sekcje są puste. Przy pełnej liście jest mały, bo znacznik dodaje wiersz pod sprawą, która nie ma terminu ani notatki.

## Pliki

| Plik | Zmiana |
|------|--------|
| `src/domain/case.ts`, `src/domain/case.test.ts` | nowe `selectOpen` |
| `src/ui/CaseList.tsx` | jedna lista, nagłówek i zajętość „Teraz” |
| `src/ui/CaseDetails.tsx` | znacznik zawsze, bez opcji `showStage`; notatka w osobnym elemencie |
| `src/ui/ReviewBar.tsx` | bez `showStage`, ten sam znacznik w pasku |
| `src/App.tsx` | jedna lista zamiast trzech |
| `src/style.css` | znacznik, nagłówek listy, zawijanie szczegółów |
| `src/test/helpers.ts` | `titlesIn` zamiast `titlesUnder` |
| `src/App.test.tsx`, `src/App.changes.test.tsx`, `src/App.review.test.tsx`, `src/App.backup.test.tsx` | patrz „Wpływ na testy” |
| `PLAN.md` | D1 i D2: jedna lista zamiast trzech; D3: „na swojej liście” → „na liście”; wiersz T09 |
| `docs/tasks/T09-jedna-lista.md` | status |

Bez zmian w `src/storage/`, `src/domain/backup.ts`, `AddCase`, `EditCase`, `StageField` i `PostponeQuestion`. Bez nowych zależności.

## Interfejsy

```ts
// src/domain/case.ts: obecne eksporty bez zmian oraz
/** Wszystkie otwarte sprawy: „Teraz”, „Do załatwienia”, „Długoterminowe”, a w każdym miejscu kolejność z D2. */
export function selectOpen(cases: readonly Case[]): Case[];

// src/ui/CaseList.tsx
export function CaseList(props: {
  /** Wszystkie otwarte sprawy, w kolejności z selectOpen. */
  cases: readonly Case[];
  nowCount: number;
  today: LocalDate;
  onEdit: (item: Case) => void;
  onClose: (item: Case) => void;
}): ReactNode;

// src/test/helpers.ts
/** Treści spraw ze znacznikiem tego miejsca, w kolejności z listy „Sprawy”. */
export function titlesIn(stage: Stage): string[];
```

## Reguły

- Znacznik stoi pod treścią, przed pilnością, terminem i notatką. Jest zwykłym tekstem, więc czyta go czytnik ekranu. Nie jest przyciskiem: miejsce zmienia się w „Edytuj”.
- Wszystkie trzy znaczniki wyglądają tak samo. Miejsce rozpoznaje się po słowie, nie po kolorze. Kontrast to co najmniej 4,5:1 w obu motywach.
- Znacznik, „Pilne” i termin zawijają się i nigdy nie są ucięte. Uciąć wolno tylko notatkę, do jednego wiersza. Dotyczy to też paska „Do sprawdzenia”.
- Lista zostaje jedną sekcją z nagłówkiem `h2`, żeby czytnik ekranu mógł do niej przejść.
- Pytanie przy pełnym „Teraz” i jego tekst zostają: „„Teraz” jest pełne (limit 5). Którą sprawę odłożyć do „Do załatwienia”?”.
- Po zapisie edycji fokus jest na „Edytuj” tej samej sprawy, także gdy zmieniła miejsce na liście.

## Przypadki brzegowe

| Sytuacja | Co widać |
|----------|----------|
| brak spraw | „Nie masz jeszcze żadnych spraw.”, bez listy |
| wszystkie zamknięte | „Nie masz otwartych spraw.”, bez listy, sekcja „Zamknięte” jak dziś |
| nic w „Teraz” | lista bez napisu „Teraz: …” |
| 6 lub więcej w „Teraz” po wczytaniu kopii | wszystkie na liście i „Teraz: 6 z 5” |
| szósta sprawa w „Teraz” przez dodanie, edycję lub pasek | pytanie, którą odłożyć; przed wyborem nic się nie zapisuje |
| przywrócenie przy pełnym „Teraz” | sprawa ze znacznikiem „Do załatwienia” i obecny komunikat |
| sprawa także w „Do sprawdzenia” | widać ją w pasku i na liście, w obu ze znacznikiem |
| długa treść bez spacji, długa notatka | treść się zawija, notatka jest ucięta, nic nie wystaje w bok |
| uszkodzone dane lub z nowszej wersji | bez listy, komunikat i pobieranie jak dziś |
| kopia pobrana przed T09 | wczytuje się bez zmian |

## Wpływ na testy

Prototyp uruchomiono na obecnych 231 testach. Bez zmian w testach nie przechodzi 27, bo szukają spraw pod trzema nagłówkami. Po podmianie samej funkcji pomocniczej zostają 3, które sprawdzają zmieniany wygląd:

| Test | Nowe oczekiwanie |
|------|------------------|
| `App.test.tsx`, „pusty zapis…” | jedyny nagłówek `h2` to „Kopia zapasowa” |
| `App.changes.test.tsx`, „pilność, termin i notatka…” | znacznik przed szczegółami, a bez szczegółów sam znacznik |
| `App.review.test.tsx`, „sprawa po terminie…” | znacznik na liście i w pasku |

W pozostałych testach zmienia się tylko sposób szukania spraw: `titlesUnder('Teraz (5 z 5)')` → `titlesIn('now')`. Oczekiwane sprawy i ich kolejność zostają. Liczby z dawnych nagłówków sprawdzają osobne testy z kroku 2. Testy w `src/storage/` i `src/domain/backup.test.ts` przechodzą bez żadnych zmian.

## Kroki

W każdym kroku najpierw test, który nie przechodzi, potem kod, na końcu commit.

- [ ] **1. Model.** `selectOpen`: sprawy z trzech miejsc podane w złej kolejności wychodzą jako „Teraz”, „Do załatwienia”, „Długoterminowe”. Pilna długoterminowa jest po zwykłej z „Teraz”. Zamkniętej nie ma. Sześć spraw w „Teraz” zostaje w całości.
- [ ] **2. Lista.**
  - Nagłówek „Sprawy (N)” i znacznik przy każdej sprawie.
  - „Teraz: 2 z 5”, „Teraz: 6 z 5” i brak napisu przy zerze.
  - Bez spraw i z samymi zamkniętymi nie ma listy.
- [ ] **3. Edycja.** Zmiana miejsca zmienia znacznik i pozycję, a fokus zostaje na sprawie. Limit w dodawaniu, edycji i pasku sprawdzają obecne testy.
- [ ] **4. Przeglądarka.** Chromium na zbudowanej aplikacji:
  - 320 px, 360 px i komputer, oba motywy, czcionka 200%,
  - brak spraw, jedna, sześć w różnych miejscach, sześć w „Teraz”, długa treść i notatka,
  - klawiatura: edycja ze zmianą miejsca i pytanie przy pełnym „Teraz”,
  - pobranie kopii w obecnej wersji i wczytanie jej w nowej.
- [ ] **5. Dokumenty i PR** ze zrzutami w wątku.

## Poza zakresem

- Filtry, wyszukiwanie, ręczna kolejność, zmiana miejsca kliknięciem w znacznik.
- Zmiana wyglądu formularza, „Zamkniętych” i kopii zapasowej.
- Zmiana nazw miejsc, limitu i formatu danych.

## Kryteria akceptacji

- [ ] Na ekranie nie ma nagłówków „Teraz (…)”, „Do załatwienia (…)” i „Długoterminowe (…)”, a każda otwarta sprawa ma znacznik miejsca.
- [ ] Miejsce można wybrać przy dodawaniu i zmienić w „Edytuj”.
- [ ] Szósta sprawa w „Teraz” wywołuje pytanie przy dodawaniu, w edycji i w pasku.
- [ ] Kopia z obecnej wersji wczytuje się w nowej, a `src/storage/` nie ma zmian.
- [ ] Przy 320 px i 360 px oraz przy czcionce 200% nic nie wymaga przewijania w bok, a znacznik i termin są widoczne w całości.
- [ ] Przy 360 px i jednej sprawie długoterminowej odcinek od formularza do „Kopii zapasowej” jest o co najmniej 90 px krótszy niż dziś.
- [ ] Lint, typecheck, testy i build bez błędów, lokalnie i w CI.
- [ ] Zmienione są tylko pliki z tabeli.

## Na co uważać w review

- **Podmiana w testach** nie może osłabić sprawdzania: lista oczekiwanych spraw w każdym teście zostaje ta sama.
- **`titlesIn` czyta tylko listę „Sprawy”.** Ta sama sprawa bywa też w pasku „Do sprawdzenia”.
- **Merge kodu od razu publikuje aplikację.** Dane się nie zmieniają, więc powrót do poprzedniej wersji jest bezpieczny.
