# T05: Pasek „Do sprawdzenia”

**Status:** done (2026-12-24, PR 14) · **Gałąź:** `t05-do-sprawdzenia` · **Wykonawca:** Claude Code w trybie solo

## Cel

Po otwarciu aplikacji od razu widać sprawy, które dawno nie były ruszane albo mają bliski termin. Każdą załatwia się jednym kliknięciem.

## Kontekst

`PLAN.md`: D2, D3 i „Przypadki brzegowe”. Wybór spraw jest w `selectAttention` (`src/domain/case.ts`), ale ekran z niego nie korzysta. T04 zostawiło na to zadanie wyróżnienie spraw po terminie i odświeżanie dzisiejszej daty.

## Do akceptacji

Plan tego nie rozstrzyga, a akceptacja specyfikacji to zatwierdza:

1. **„Zostaw” przy bliskim terminie ukrywa sprawę do jutra.** Dziś D3 ma lukę: sprawa z terminem do 3 dni nie zniknęłaby z paska mimo kliknięcia. Od 3 dni przed terminem aplikacja pyta więc raz dziennie, także po terminie, aż sprawę zamkniesz, przeniesiesz do „Teraz” albo zmienisz termin. Bez bliskiego terminu „Zostaw” działa jak w D3: 7 lub 30 dni.
2. **Każda zapisana zmiana działa tak samo.** Edycja, przeniesienie, odłożenie i przywrócenie sprawy z bliskim terminem też ukrywają ją w pasku do jutra.
3. **„Przenieś” to dwa przyciski z nazwami miejsc**, a nie okno z wyborem. Dzięki temu przeniesienie to jedno kliknięcie.
4. **Przy pełnym „Teraz” pytanie, którą sprawę odłożyć, pojawia się pod przenoszoną sprawą.** Przycisk „Nie przenoś” je zamyka.
5. **Sprawa z paska jest też na swojej liście.** Pasek przypomina, a niczego nie zabiera. Treść i termin poprawia się przyciskiem „Edytuj” na liście. Pusty pasek znika.
6. **Po terminie jest sprawa z terminem wcześniejszym niż dziś.** Na każdej liście i w pasku zamiast „Termin: 20.12.2026” ma wyróżnione „Po terminie: 20.12.2026”.

## Wygląd

```text
Zostawiono „Umówić dentystę”. Następne sprawdzenie: 31.12.2026.

Do sprawdzenia (7)
  Zapłacić za prąd
  Do załatwienia · Pilne · Po terminie: 20.12.2026
  [Zostaw] [Zamknij]  Przenieś do: [Teraz] [Długoterminowe]
  …
  i jeszcze 2

Teraz (5 z 5)
…

Po kliknięciu [Teraz], gdy jest pełne, pod tą sprawą:
  „Teraz” jest pełne (limit 5). Którą sprawę odłożyć do „Do załatwienia”?
  [Raport] [Bank] [Auto] [Lekarz] [Podatki]
  [Nie przenoś]
```

## Pliki

| Plik | Zmiana |
|------|--------|
| `src/domain/case.ts`, `src/domain/case.test.ts` | funkcje z „Interfejsów” |
| `src/ui/useCases.ts` | `today`, `keep` |
| `src/ui/ReviewBar.tsx` | nowy: pasek z przyciskami i pytaniem |
| `src/ui/CaseDetails.tsx` | nowy: linia pod treścią, wspólna dla list i paska |
| `src/ui/CaseList.tsx` | korzysta z `CaseDetails` |
| `src/ui/Notice.tsx` | komunikaty po „Zostaw” i przeniesieniu |
| `src/App.tsx`, `src/style.css` | złożenie ekranu, wygląd |
| `src/App.review.test.tsx` | nowy: testy ekranu z kroków 2–5 |
| `src/App.test.tsx` | stała data. Dziś testy używają zegara komputera, a ich sprawy mają przegląd 2027-01-10, więc od tego dnia pojawiałby się w nich pasek |
| `src/App.changes.test.tsx` | jedna oczekiwana data: 2027-01-23 → 2027-01-12, bo sprawa ma termin 2027-01-15 |
| `PLAN.md` | reguły z „Do akceptacji” w D3, link do specyfikacji |
| `docs/tasks/T05-do-sprawdzenia.md` | status |

Reszta pozostaje nietknięta, także `src/storage/`: format danych się nie zmienia. Bez nowych zależności.

## Interfejsy

```ts
// src/domain/case.ts: obecne eksporty bez zmian poza nextReview
/** Zwykły odstęp dla miejsca, ale nie później niż 3 dni przed terminem i nie wcześniej niż jutro. */
export function nextReview(item: Pick<Case, 'stage' | 'dueOn'>, today: LocalDate): LocalDate;
/** „Zostaw”: zmienia tylko reviewOn. */
export function keepCase(item: Case, today: LocalDate): Case;
/** Otwarta sprawa z terminem wcześniejszym niż dziś. */
export function isOverdue(item: Case, today: LocalDate): boolean;

// src/ui/useCases.ts: obecne pola bez zmian oraz
export type KeepResult = { ok: true; reviewOn: LocalDate } | { ok: false; reason: ChangeProblem };
today: LocalDate;
keep: (id: string) => KeepResult;

// src/ui/ReviewBar.tsx
export const REVIEW_BAR_LIMIT = 5;
export function ReviewBar(props: {
  /** Wszystkie sprawy z selectAttention. */
  cases: readonly Case[];
  /** Sprawy z „Teraz”, z których można odłożyć jedną. */
  nowCases: readonly Case[];
  today: LocalDate;
  onKeep: (item: Case) => void;
  onMove: (item: Case, stage: Stage, postponeId: string | null) => ChangeResult;
  onClose: (item: Case) => void;
}): ReactNode;
```

Przeniesienie nie ma osobnej funkcji: to `edit(item, { ...item, stage }, postponeId)`, które już pilnuje limitu i świeżego odczytu.

## Reguły

### Data przeglądu

- Dziś `2026-12-24`, miejsce `todo`:

  | Termin | `reviewOn` |
  |--------|------------|
  | brak | 2026-12-31 |
  | 2027-01-04 | 2026-12-31 |
  | 2027-01-02 | 2026-12-30 |
  | 2026-12-28 | 2026-12-25 |
  | 2026-12-20 | 2026-12-25 |

- `selectAttention` pokazuje sprawę spoza „Teraz”, gdy `reviewOn` jest dziś lub wcześniej **albo** gdy termin jest bliski, a `reviewOn` wypada później niż jutro. Drugi warunek obejmuje sprawy zapisane przed T05: ich `reviewOn` nie zna terminu, więc bez niego pasek mógłby przegapić termin.
- `createCase`, `editCase`, `reopenCase`, `makeRoomInNow` i `keepCase` liczą datę tą samą funkcją `nextReview`, od miejsca i terminu **po** zmianie.

### Pasek

- Stoi pod dodawaniem i komunikatem, nad „Teraz”. Kolejność jak na listach. Pokazuje 5 pierwszych spraw i tekst „i jeszcze N”. Nagłówek podaje liczbę wszystkich. Po załatwieniu jednej wchodzi następna.
- Pod treścią jest nazwa miejsca, a potem to samo co na liście: pilność, termin, notatka.
- „Przenieś do” pokazuje dwa miejsca, w których sprawy nie ma.
- Nazwy dla czytnika ekranu: „Zostaw: {treść}”, „Zamknij: {treść}”, „Przenieś do „{miejsce}”: {treść}”.
- Każda czynność czyta zapis od nowa i liczy datę z zegara w chwili kliknięcia, tak jak w T04.
- Po udanej czynności i po problemie fokus jest na komunikacie. Pasek stoi zaraz za nim, więc Tab prowadzi do następnej sprawy (po zamknięciu najpierw do „Cofnij”).

### Pytanie przy pełnym „Teraz”

- To obecny `PostponeQuestion` w osobnym formularzu pod sprawą. Odłożenie i przeniesienie to jeden zapis.
- Otwarte jest najwyżej jedno pytanie. Znika po „Nie przenoś”, po każdej innej udanej czynności w pasku i gdy sprawa zniknie z paska.
- Po „Nie przenoś” fokus wraca na przycisk „Teraz” tej sprawy.
- Gdy wybranej sprawy nie ma już w „Teraz”, a miejsca nadal brak, pytanie zostaje z aktualną listą.

### Dzisiejsza data

- `today` odświeża się po zdarzeniach `focus` (okno) i `visibilitychange` (dokument) oraz przy każdej zmianie danych. Bez zegara w tle: w oknie, które cały czas jest na wierzchu, data zmieni się przy pierwszej czynności.
- Rozpoczęta edycja i wpisany tekst zostają.

### Komunikaty

| Sytuacja | Tekst |
|----------|-------|
| zostawiono | Zostawiono „{treść}”. Następne sprawdzenie: 31.12.2026. |
| przeniesiono | Przeniesiono „{treść}” do „{miejsce}”. |
| zamknięto | bez zmian, z „Cofnij” |
| `gone`, `write-failed`, `invalid` | teksty z T04 dla zamykania |

„Zostaw” i przeniesienie nie mają „Cofnij”: sprawa jest nadal na liście i można ją poprawić.

„Po terminie” jest napisane słowami i pogrubione, a kolor tylko to wzmacnia. Kontrast to co najmniej 4,5:1 w obu motywach, więc wyróżnienie nie dziedziczy przezroczystości `.details`.

## Kroki

W każdym kroku najpierw test, który nie przechodzi, potem kod, na końcu commit.

- [ ] **1. Model.** Testy w `case.test.ts`:
  - `nextReview` daje daty z tabeli, a `longterm` z terminem `2027-01-15` daje `2027-01-12`.
  - `keepCase` zmienia tylko `reviewOn`. Sprawa z terminem jutro znika z `selectAttention` dziś, a wraca następnego dnia.
  - Sprawa zapisana przed T05 (termin `2026-12-26`, `reviewOn` `2026-12-31`) jest w `selectAttention`.
  - `editCase` z nowym terminem, `reopenCase` i `makeRoomInNow` ze sprawą po terminie dają `2026-12-25`.
  - `isOverdue`: wczoraj tak; dziś, bez terminu i zamknięta nie.
- [ ] **2. Pasek.** Stała data w `App.test.tsx`, potem testy:
  - Bez spraw do sprawdzenia nie ma paska. Sprawa z „Teraz” do niego nie trafia.
  - 7 spraw: nagłówek „Do sprawdzenia (7)”, 5 na ekranie, „i jeszcze 2”. Po „Zostaw” widać szóstą i „i jeszcze 1”.
  - Sprawa jest jednocześnie w pasku i na swojej liście.
  - „Po terminie: 20.12.2026” jest na liście i w pasku. Termin dziś to nadal „Termin: 24.12.2026”.
- [ ] **3. Czynności.**
  - „Zostaw”: nowa data w zapisie i w komunikacie, reszta pól bez zmian, fokus na komunikacie.
  - Przeniesienie do „Długoterminowe”: `reviewOn` `2027-01-23`, komunikat z nazwą miejsca.
  - „Zamknij” i „Cofnij”: sprawa wraca na listę, a nie do paska.
  - Nieudany zapis: komunikat, a sprawa zostaje w pasku.
- [ ] **4. Pełne „Teraz”.**
  - Pytanie z pięcioma sprawami, nic nie zapisano. Wybór odkłada jedną i przenosi drugą.
  - „Nie przenoś” chowa pytanie i nic nie zapisuje. Pytanie przy drugiej sprawie zastępuje pierwsze.
- [ ] **5. Nowy dzień i dwie karty.**
  - Data zmienia się na `2026-12-25`: po `focus` w pasku pojawia się sprawa z przeglądem tego dnia. To samo po `visibilitychange`. Otwarte okno edycji i wpisany tekst zostają.
  - Druga karta zamknęła sprawę bez zdarzenia `storage`: „Zostaw” i przeniesienie dają `gone` i jej nie otwierają.
  - Druga karta zmieniła notatkę: „Zostaw” i przeniesienie jej nie cofają.
- [ ] **6. Wygląd i przeglądarka.** Sprawdzenie w Chromium: przegląd kilku spraw samą klawiaturą, pytanie, 320 px, długi tytuł bez spacji, jasny i ciemny motyw, kontrast. Zrzuty ekranu trafiają do wątku.
- [ ] **7. Dokumenty i PR.** `PLAN.md`, lint, typecheck, testy, build, PR z raportem. Merguje Człowiek.

Regułę daty wypróbowano na obecnym kodzie: ze 127 testów zmienia się wynik jednego, tego z tabeli plików.

## Poza zakresem

- Ustawianie własnej daty przeglądu, „Edytuj” w pasku, rozwijanie „i jeszcze N”.
- Powiadomienia w tle: poza MVP.
- T06: kopia danych. Do tego czasu aplikacja nadal jest do wypróbowania, a nie na prawdziwe sprawy.

## Kryteria akceptacji

- [ ] Wszystkie testy z kroków 1–5 istnieją i przechodzą.
- [ ] Lint, typecheck, testy i build bez błędów, lokalnie i w CI.
- [ ] W Chromium „Zostaw”, przeniesienie i zamknięcie z paska są widoczne po odświeżeniu strony.
- [ ] Przegląd działa z klawiatury, a fokus jest tam, gdzie mówią „Reguły”.
- [ ] Przy 320 px nic nie wymaga przewijania w bok.
- [ ] `src/domain/` nie importuje Reacta ani `src/storage/` i nie czyta zegara.
- [ ] Zmienione są tylko pliki z tabeli.
- [ ] Człowiek przejrzał kilka spraw z paska u siebie na Windows i ocenił wygodę.

## Na co uważać w review

- **Miejsce i termin po zmianie:** `nextReview` policzone ze starych wartości dałoby złą datę przy jednoczesnej zmianie miejsca i terminu.
- **Dwa przyciski „Zamknij: {treść}” na ekranie:** jeden w pasku, drugi na liście. Testy szukają ich w konkretnej sekcji.
- **Fokus po „Zostaw”:** kliknięty przycisk znika, więc bez przeniesienia fokusu klawiatura wracałaby na początek strony.
