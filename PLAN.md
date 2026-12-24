# PLAN: Cases

Stan na 2026-12-24. Decyzje D1–D7 Człowiek zaakceptował 2026-12-24.

## Cel

Kalendarz pilnuje rzeczy z godziną. Cases pilnuje całej reszty: spraw na teraz, rzeczy do załatwienia i długoterminowych założeń. Otwieram aplikację i w kilka sekund widzę, czym się zająć i co dawno nie było ruszane.

**Poza MVP:** konta, synchronizacja między urządzeniami, integracja z kalendarzem, powiadomienia w tle, podzadania, tagi.

## Decyzje

### D1. Trzy miejsca na sprawy, a pilność osobno (`approved`)

| Miejsce | W kodzie | Co tam trafia |
|---------|----------|---------------|
| **Teraz** | `now` | To, czym się zajmuję. Obejmuje „w trakcie”. |
| **Do załatwienia** | `todo` | Konkretne sprawy, które czekają na kolej. Tu domyślnie trafia nowa sprawa. |
| **Długoterminowe** | `longterm` | Założenia i pomysły na kiedyś. |

Nad przełącznikiem miejsca na ekranie stoi „Status”. Wszystkie otwarte sprawy są na jednej liście, a miejsce pokazuje mały znacznik przy każdej z nich. „Pilne” nie jest czwartym miejscem, bo pilna może być sprawa z każdego. Zamknięcie zapisuje datę `closedAt`, więc sprawę da się przywrócić. Zamknięte sprawy są w zwiniętej sekcji na dole, od ostatnio zamkniętej. Trwałego usuwania nie ma. Osobny status „w trakcie” odrzucamy: znaczyłby to samo co „Teraz”.

Przy szybkim dodawaniu podaje się tylko treść i miejsce. Po każdym dodaniu wybór wraca do „Do załatwienia”. Pilność, termin, notatkę i nowe miejsce ustawia się w oknie edycji. „Zamknij” działa od razu, a pomyłkę naprawia „Cofnij”.

### D2. Najwyżej 5 spraw w „Teraz” (`approved`)

- Przy próbie dodania szóstej aplikacja pyta, którą odłożyć do „Do załatwienia”. Pilna sprawa też się liczy. Tak samo jest przy przenoszeniu. Wyjątek: przywracana sprawa trafia wtedy do „Do załatwienia” bez pytania, a komunikat o tym mówi.
- Kolejność: „Teraz”, „Do załatwienia”, „Długoterminowe”, a w każdym miejscu pilne, najbliższy termin, najstarsze. Nie ma ręcznych priorytetów 1–5.
- Aplikacja nie ukrywa żadnej otwartej sprawy. Nagłówek listy podaje ich liczbę, a obok stoi zajętość limitu, np. „Teraz: 2 z 5”. Znika, gdy w „Teraz” nic nie ma. Nadmiar po wczytaniu kopii jest widoczny.

### D3. Każda otwarta sprawa ma datę przeglądu (`approved`)

- `reviewOn` ustawia się samo: za 7 dni dla „Teraz” i „Do załatwienia”, za 30 dni dla „Długoterminowych”. Dzięki temu żadna sprawa nie może zostać zapomniana na zawsze.
- Przy terminie przegląd wypada najpóźniej 3 dni przed nim, ale nie wcześniej niż jutro. Od 3 dni przed terminem, także po nim, aplikacja pyta więc raz dziennie.
- Zapisana zmiana liczy się jak przegląd: edycja, przeniesienie, odłożenie i przywrócenie ustawiają nową datę od dziś. Zapis bez zmian i zamknięcie jej nie ruszają.
- Na głównym widoku pasek **Do sprawdzenia** pokazuje sprawy spoza „Teraz”, którym nadeszła data przeglądu. Pokazuje 5 pierwszych i „jeszcze N”. Sprawa jest nadal na liście, a pusty pasek znika. Sprawa zapisana przed T05 z terminem do 3 dni też się w nim pojawia, choć jej data przeglądu nie uwzględnia terminu.
- Przegląd to jedno kliknięcie: *zostaw*, *przenieś* albo *zamknij*. Każde z nich ustawia nową datę lub zamyka sprawę. „Przenieś” to osobny przycisk dla każdego miejsca, a przy pełnym „Teraz” pod sprawą pojawia się pytanie z D2.
- Sprawa z terminem wcześniejszym niż dziś ma na liście i w pasku wyróżniony napis „Po terminie”.
- Aplikacja przypomina po otwarciu, nie w tle. Przeglądarkowe API do planowania powiadomień bez serwera [porzucono](https://developer.chrome.com/docs/web-platform/notification-triggers). W zamian wystarczy cotygodniowe wydarzenie „Przegląd Cases” w zwykłym kalendarzu.

### D4. `localStorage` i kopia JSON (`approved`)

- Klucz `cases.v1`, zawartość `{ "schemaVersion": 1, "cases": [...] }`. Kopia ma ten sam format i pole `exportedAt`.
- Kopia jest w oknie „Ustawienia” pod kołem zębatym. Na ekranie głównym zostają tylko przypomnienie o kopii i komunikat o danych, których nie da się odczytać.
- Wczytanie kopii sprawdza cały plik i dopiero po potwierdzeniu zastępuje wszystkie sprawy. Okno podaje liczbę spraw w kopii i w aplikacji oraz ile obecnych spraw zniknie. Przy błędzie obecne dane zostają.
- „Cofnij” po wczytaniu przywraca poprzednie dane co do znaku, do następnej czynności lub odświeżenia strony. Gdy dane w międzyczasie zmieniła inna karta, odmawia.
- Jedna uszkodzona sprawa blokuje odczyt całości. Pominięta po cichu zniknęłaby na zawsze przy następnym zapisie.
- Zapis odmawia, gdy w przeglądarce leżą dane uszkodzone lub z nowszej wersji. Zastąpić je można tylko świadomie, kopią: okno ostrzega i proponuje pobranie surowej treści.
- IndexedDB odkładamy. Kilkaset krótkich spraw to ułamek limitu (około 5 MiB), a zapis jest prostszy i łatwiejszy do testowania. Wracamy do tematu przy załącznikach albo danych powyżej 1 MB.
- Przeglądarka może usunąć dane: Safari robi to [po 7 dniach bez użycia](https://developer.mozilla.org/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria). Prosimy więc o trwały zapis (`navigator.storage.persist()`) po pobraniu i po wczytaniu kopii, a odmowę opisuje jedno zdanie przy kopii.
- O kopii przypominamy, gdy ostatnia ma ponad 30 dni, a bez żadnej kopii po 7 dniach od najstarszej sprawy. Datę trzyma osobny klucz `cases.lastBackup`. Oznacza kliknięcie „Pobierz kopię” albo wczytanie, bo przeglądarka nie mówi, czy plik się zapisał.

### D5. Środowisko (`approved`)

React 19, Vite 8, Vitest 5, ESLint 10, Node 24. **TypeScript zostaje na 6.0**, bo `typescript-eslint` 8.77 nie obsługuje jeszcze 7.x. Bez biblioteki stanu i komponentów.

### D6. GitHub Pages i praca bez internetu (`approved`)

- Adres `https://kokkerstar.github.io/Cases/`. Publikuje go CI po każdym merge na `main`, gdy testy są zielone. Aplikację może otworzyć każdy, ale sprawy zostają w przeglądarce.
- Każde urządzenie i każdy adres ma osobną listę. Przenosi się ją kopią z D4, która zastępuje całość.
- `public/sw.js` najpierw pyta sieć, a zapisaną wersję podaje przy błędzie albo po 3 sekundach. Odświeżenie strony wystarcza więc, żeby dostać nową wersję. Nowa wersja zastępuje poprzednią dopiero, gdy pobrały się wszystkie jej pliki.
- Piszemy go sami, bo `vite-plugin-pwa` domyślnie podaje najpierw starą wersję. Nazwy i miejsca pliku nie zmieniamy: tylko pod tym adresem urządzenia szukają poprawki.
- Strony jednego konta dzielą `localStorage` i pamięć plików. Cases używa tylko `cases.*` i `cases-offline-*`, a Menu `menu.*` i `menu-*`. Pod tym kontem publikujemy tylko własny, zaufany kod.

### D7. Spokojny wygląd, krótki ruch (`approved`)

- Karty na szarym tle i jeden wyróżniony przycisk w formularzu lub oknie. Kolory są zmiennymi na początku `src/style.css`, osobno dla jasnego i ciemnego motywu.
- Ruch pokazuje tylko naciśnięcie oraz pojawienie się okna i komunikatu. Nie blokuje klikania i ustępuje ustawieniu „ogranicz ruch”.
- Bez gestów przeciągania i bez biblioteki animacji, dopóki nie pojawi się coś, co naprawdę się przesuwa.

## Model danych

Typ `Case` i filtry są w `src/domain/case.ts`. Format zapisu i kopii oraz reguły kontroli danych są w `src/storage/format.ts`, a dostęp do `localStorage` w `src/storage/local.ts`.

## Przypadki brzegowe

- Uszkodzone dane w `localStorage`: komunikat i możliwość pobrania surowej treści. Aplikacja ich nie nadpisuje.
- Brak miejsca lub zablokowany zapis: komunikat, a wpisany tekst zostaje na ekranie.
- Dwie otwarte karty: druga odświeża dane po zdarzeniu `storage`. Każda zmiana czyta zapis od nowa, a edycja zapisuje tylko zmienione pola.
- Zmiana dnia przy otwartej aplikacji: dzisiejsza data odświeża się po powrocie do okna i przy każdej zmianie danych. Nowa sprawa zawsze bierze datę z zegara w chwili dodania.
- Kopia z nowszą `schemaVersion`: odmowa z wyjaśnieniem.
- Zapisana starsza wersja aplikacji i nowsze dane: zapis jest zablokowany, a komunikat ma przycisk „Odśwież stronę”.

## Etapy MVP

| # | Zadanie | Efekt | Solo bez Antigravity |
|---|---------|-------|----------------------|
| T01 | Szkielet i CI, [spec](docs/tasks/T01-szkielet.md) | Pusta aplikacja, testy, CI | ✅ tak, brak danych użytkownika |
| T02 | Model i zapis, [spec](docs/tasks/T02-model-i-zapis.md) | Typy, filtry, `localStorage` z kontrolą danych | ✅ tak, czysta logika z testami |
| T03 | Lista i dodawanie, [spec](docs/tasks/T03-lista-i-dodawanie.md) | Trzy miejsca, szybkie dodanie sprawy | ✅ tak, sprawdzenie w przeglądarce |
| T04 | Edycja, przenoszenie, zamykanie, [spec](docs/tasks/T04-edycja-i-zamykanie.md) | Limit 5 i pytanie, co odłożyć | ✅ tak, wygodę ocenia Człowiek |
| T05 | Do sprawdzenia, [spec](docs/tasks/T05-do-sprawdzenia.md) | Pasek i przegląd jednym kliknięciem | ✅ tak |
| T06 | Kopia JSON, [spec](docs/tasks/T06-kopia-json.md) | Eksport, import, przypomnienie o kopii | ⚠️ tak, ale Człowiek robi próbę na kopii danych, bo błąd kasuje dane |
| T07 | Publikacja i praca offline, [spec](docs/tasks/T07-publikacja-i-offline.md) | Adres w sieci, ikona, działanie bez internetu | ⚠️ tak, ale Człowiek włącza Pages i sprawdza telefon |
| T08 | Wygląd, [spec](docs/tasks/T08-wyglad.md) | Karty, przełącznik miejsca, krótki ruch | ✅ tak, wygląd ocenia Człowiek |
| T09 | Jedna lista, [spec](docs/tasks/T09-jedna-lista.md) | Znacznik miejsca zamiast trzech sekcji | ✅ tak, wygląd ocenia Człowiek |
| T10 | Ustawienia, [spec](docs/tasks/T10-ustawienia.md) | „Status” i kopia pod kołem zębatym | ✅ tak, wygląd ocenia Człowiek |

**Codzienne używanie zaczyna się po T06**, gdy istnieje kopia zapasowa. Brak Antigravity niczego nie blokuje. Traci się niezależnego autora kodu, dlatego zadania są małe, a diff przegląda Człowiek.
