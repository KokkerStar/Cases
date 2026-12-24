# T07: Publikacja i praca offline

**Status:** done (2026-12-24, PR 20) · **Gałąź:** `t07-publikacja-i-offline` · **Wykonawca:** Claude Code w trybie solo

## Cel

Cases otwiera się pod stałym adresem `https://kokkerstar.github.io/Cases/`, na komputerze i telefonie, także bez internetu. Da się je dodać do ekranu głównego z własną ikoną.

## Kontekst

`PLAN.md`: D4 i „Przypadki brzegowe”. `vite.config.ts` ma już `base: './'`, więc aplikacja działa w podkatalogu. Pod `kokkerstar.github.io/Menu/` działa już Menu, z podobnym rozwiązaniem offline.

## Do akceptacji

Plan tego nie rozstrzyga, a akceptacja specyfikacji to zatwierdza:

1. **Publiczny adres na GitHub Pages.** Aplikację może otworzyć każdy, ale zobaczy pustą listę. Sprawy zostają w przeglądarce i nigdzie nie są wysyłane.
2. **Publikuje się automatycznie po każdym merge na `main`, gdy CI jest zielone.** Merge staje się więc też zgodą na publikację.
3. **Z internetem aplikacja zawsze bierze najnowszą wersję, a zapisaną tylko wtedy, gdy sieć zawodzi lub nie odpowiada przez 3 sekundy.** Nie ma pytania „jest nowa wersja”. Zwykłe odświeżenie strony wystarcza, więc obecne komunikaty „Odśwież stronę” są nadal prawdziwe.
4. **Service worker piszemy sami, bez nowej zależności.** To jeden plik w `public/`. `vite-plugin-pwa` domyślnie zapisuje pliki z góry i podaje starą wersję do czasu aktualizacji, czyli odwrotnie niż w punkcie 3.
5. **Każde urządzenie i każdy adres ma osobną listę.** Synchronizacji nie ma (poza MVP). Sprawy z `localhost` przenosi się kopią z T06. Kopia zastępuje całość, więc nie połączy list z komputera i telefonu: na co dzień warto wybrać jedno urządzenie.

## Wspólny adres z Menu

Strony jednego konta na GitHub Pages dzielą `localStorage` i pamięć plików, mimo osobnych katalogów. Sprawdzone 2026-12-24 w opublikowanym kodzie Menu:

| Co | Menu | Cases |
|----|------|-------|
| klucze `localStorage` | `menu.*` | `cases.v1`, `cases.lastBackup` |
| pamięć plików | `menu-v1`, sprząta tylko `menu-*` | `cases-offline-v1`, sprząta tylko `cases-offline-*` |
| zasięg service workera | `/Menu/` | `/Cases/` |

Kolizji nie ma. Zostają dwa skutki: „Wyczyść dane witryny” usuwa dane obu aplikacji, a kod każdej strony tego konta mógłby odczytać sprawy. Dlatego pod tym kontem publikujemy tylko własny, zaufany kod.

## Pliki

| Plik | Zmiana |
|------|--------|
| `public/sw.js` | nowy: praca offline. Zwykły JavaScript, bo przeglądarka pobiera go bez budowania spod stałego adresu |
| `src/offline/sw.test.ts` | nowy: testy `public/sw.js` na atrapach |
| `src/offline/register.ts`, `src/offline/register.test.ts` | nowe: włączenie service workera |
| `src/main.tsx` | wywołanie `registerOffline` |
| `public/manifest.webmanifest` | nowy: nazwa, ikony, okno bez paska przeglądarki |
| `public/icon.svg`, `public/icon-192.png`, `public/icon-512.png`, `public/apple-touch-icon.png` | nowe: ikona |
| `index.html` | ikony, manifest, opis, kolor paska |
| `src/ui/LoadProblem.tsx`, `src/App.test.tsx` | przycisk „Odśwież stronę” przy nowszej wersji danych |
| `.github/workflows/ci.yml` | publikacja po zielonym CI na `main` |
| `PLAN.md` | nowa decyzja D6, link do specyfikacji |
| `docs/tasks/T07-publikacja-i-offline.md` | status |

Bez nowych zależności.

## Interfejsy

```ts
// src/offline/register.ts: nigdy nie rzuca i nie blokuje startu aplikacji
export function registerOffline(enabled: boolean): Promise<void>;
// src/main.tsx
void registerOffline(import.meta.env.PROD);
```

`registerOffline` woła `navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })`. Gdy `enabled` jest fałszem, przeglądarka nie ma tego API albo odmawia, aplikacja działa dalej, tylko bez trybu offline.

```js
// public/sw.js
const CACHE_PREFIX = 'cases-offline-';
const CACHE_NAME = 'cases-offline-v1';
const NETWORK_TIMEOUT_MS = 3000;
```

## Reguły

### Service worker

- **Instalacja:** pobiera stronę (`cache: 'no-cache'`), wszystkie jej pliki z `./assets/` oraz manifest i ikony. Brak któregokolwiek albo strona bez plików z `./assets/` przerywa instalację. Potem `skipWaiting()`, a po aktywacji sprzątanie starych `cases-offline-*` i `clients.claim()`.
- **Poprawna strona** to odpowiedź `ok`, bez przekierowania, z co najmniej jednym plikiem z `./assets/`. Tylko taka trafia do pamięci.
- **Otwarcie strony** (`/Cases/` i `/Cases/index.html`, także z `?…`): najpierw sieć z `cache: 'no-cache'`, bo Pages pozwala trzymać stronę 10 minut. Przy błędzie sieci, niepoprawnej odpowiedzi lub po 3 sekundach zwraca zapisaną stronę. Bez zapisanej strony czeka na sieć i oddaje to, co przyszło.
- **Aktualizacja w tle:** poprawna strona z sieci jest zapisywana, nawet gdy przyszła po 3 sekundach. Kolejność: najpierw nowe pliki, potem strona, na końcu sprzątanie. Gdy któryś plik się nie pobierze, zostaje cała poprzednia wersja.
- **Sprzątanie** zostawia pliki nowej i poprzedniej strony. Inaczej strona podana po 3 sekundach mogłaby stracić swoje pliki w trakcie ładowania.
- Aktualizacje wykonują się po kolei, nigdy równolegle.
- **Pliki z `./assets/`:** najpierw pamięć, potem sieć, bo ich nazwy zmieniają się z treścią. Manifest i ikony: najpierw sieć, potem pamięć.
- Pamięć przeszukujemy tylko w `CACHE_NAME` i z `ignoreVary: true`. Inne adresy, metody i pliki spoza katalogu aplikacji przechodzą bez zmian.
- Service worker nie dotyka `localStorage`.

### Stara wersja a nowsze dane

Zapisana starsza wersja może trafić na dane z nowszą `schemaVersion`, na przykład gdy sieć padła zaraz po aktualizacji. `saveCases` już odmawia wtedy zapisu, więc nic nie ginie. Aplikacja z ekranu głównego nie ma przycisku odświeżania, dlatego komunikat o nowszej wersji dostaje przycisk **„Odśwież stronę”** (`window.location.reload()`). Tekst komunikatu się nie zmienia.

### Manifest i ikona

- `name` i `short_name`: „Cases”. `description`: „Sprawy bez godziny: na teraz, do załatwienia i długoterminowe.” `lang`: `pl`. `start_url` i `scope`: `./`. `display`: `standalone`. `id` pomijamy, wtedy jest nim `start_url`.
- Ikona to trzy poziome paski listy, górny wyróżniony („Teraz”). Tło sięga krawędzi, a rysunek mieści się w środkowych 80%, więc ten sam plik 512 służy jako `any` i `maskable`. `apple-touch-icon.png` ma 180 px i nie ma przezroczystości.
- `theme-color` ma dwa warianty, dla jasnego i ciemnego motywu.

### Publikacja

- W zadaniu `ci`, tylko przy `push` na `main`, po buildzie: `actions/upload-pages-artifact@v5` z `path: dist`. Publikujemy więc dokładnie to, co przeszło testy.
- Nowe zadanie `deploy`: `needs: ci`, ten sam warunek, `actions/deploy-pages@v5`, środowisko `github-pages`, uprawnienia `pages: write` i `id-token: write` **tylko w tym zadaniu**. `concurrency: pages`, bez przerywania trwającej publikacji.
- Wycofanie złej wersji: PR z `git revert`. Po merge urządzenia dostają poprzedni kod przy następnym otwarciu z internetem.

## Kroki

W każdym kroku najpierw test, który nie przechodzi, potem kod, na końcu commit.

- [ ] **1. Service worker.** `sw.test.ts` wczytuje plik przez `?raw` i uruchamia go z atrapami `self`, `caches` i `fetch`:
  - Instalacja zapisuje stronę, jej pliki, manifest i ikony. Brak jednego pliku lub strona bez plików z `./assets/` ją przerywa.
  - Aktywacja usuwa `cases-offline-v0`, a zostawia `menu-v1` i `cases-offline-v1`.
  - Strona: sieć działa, błąd sieci, 404, przekierowanie, brak odpowiedzi przez 3 s, brak zapisanej strony.
  - Nowa strona, której plik się nie pobrał, nie zastępuje poprzedniej: następne otwarcie bez sieci daje starą stronę i jej pliki.
  - Po aktualizacji są pliki nowej i poprzedniej strony, a jeszcze starszych nie ma.
  - Strona podana po 3 s zapisuje się w tle i jest nową wersją przy następnym otwarciu.
  - `POST`, inny host i `/Menu/` nie są obsługiwane.
- [ ] **2. Włączenie.** `register.test.ts`: właściwy adres i opcje, `enabled = false`, brak API, odmowa przeglądarki.
- [ ] **3. „Odśwież stronę”.** `App.test.tsx`: przycisk jest przy `newer-version`, a nie ma go przy `corrupt` i `unavailable`.
- [ ] **4. Manifest, ikony, `index.html`.** Zrzut ikony trafia do wątku.
- [ ] **5. Publikacja.** Zmiana `ci.yml`.
- [ ] **6. Przeglądarka.** Chromium na zbudowanej aplikacji podanej z katalogu `/Cases/`:
  - Po pierwszym otwarciu serwer się zatrzymuje: strona otwiera się ponownie, a dodana sprawa zostaje.
  - Podmiana na nowy build: jedno odświeżenie pokazuje nową wersję, a potem bez serwera nadal nową.
  - Serwer, który nie odpowiada: zapisana strona pojawia się po około 3 s.
  - Obok w `/Menu/` działa druga strona z pamięcią `menu-v1`: obie aplikacje zachowują swoje dane i pliki.
  - Chromium nie zgłasza błędów manifestu.
- [ ] **7. Dokumenty i PR.** `PLAN.md`, lint, typecheck, testy, build, PR z raportem.

## Co robi Człowiek

**Przed merge PR z kodem:** w [ustawieniach Pages](https://github.com/KokkerStar/Cases/settings/pages) wybiera **Source: GitHub Actions**. Bez tego publikacja skończy się błędem. Wtedy wystarczy włączyć Pages i ponowić zadanie `deploy`.

**Po merge**, gdy adres działa:

1. Na `localhost`, tam gdzie są dotychczasowe sprawy, kliknij „Pobierz kopię”. Pod nowym adresem wczytaj ten plik i porównaj sprawy.
2. Rozłącz internet i otwórz adres ponownie. Sprawy są, a dodana sprawa zostaje po odświeżeniu.
3. Na telefonie otwórz adres i dodaj go do ekranu głównego, a potem otwórz z ikony w trybie samolotowym.
4. **iPhone:** aplikacja z ikony [nie dzieli danych z Safari](https://bugs.webkit.org/show_bug.cgi?id=181849). Najpierw dodaj ją do ekranu głównego i raz otwórz z ikony z internetem. Dopiero w niej dodawaj sprawy lub wczytaj kopię, a potem sprawdź, czy „Pobierz kopię” zapisuje plik.
5. Od tej chwili używaj tylko nowego adresu. Sprawy dodane na `localhost` już się w nim nie pojawią.

## Poza zakresem

- Synchronizacja i łączenie list, powiadomienia, własna domena, własny przycisk instalacji, sklep z aplikacjami.
- Zmiany w Menu.

## Kryteria akceptacji

- [ ] Wszystkie testy z kroków 1–3 istnieją i przechodzą.
- [ ] Lint, typecheck, testy i build bez błędów, lokalnie i w CI.
- [ ] Wszystkie próby z kroku 6 mają opisany wynik w PR.
- [ ] CI w PR niczego nie publikuje, a uprawnienia do publikacji ma tylko zadanie `deploy`.
- [ ] Format danych, klucze i `src/storage/` są bez zmian.
- [ ] Zmienione są tylko pliki z tabeli.
- [ ] Po merge adres odpowiada, a Człowiek przeszedł próbę z internetem i bez.

## Na co uważać w review

- **Zły service worker zostaje na urządzeniach.** Ratunkiem jest nowy `sw.js` pod tym samym adresem, dlatego nazwy i miejsca tego pliku nie wolno zmieniać.
- **Pamięć jest wspólna z Menu.** Każde usuwanie musi sprawdzać `cases-offline-`.
- **Sieć ma pierwszeństwo tylko dla strony.** Pliki z `./assets/` muszą pasować do podanej strony, inaczej zostaje pusty ekran.
