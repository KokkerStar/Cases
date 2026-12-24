# T01: Szkielet aplikacji z testami i CI

**Status:** done (2026-12-24, PR 2) · **Gałąź:** `t01-szkielet` · **Wykonawca:** Claude Code w trybie solo

## Cel

Działająca, pusta aplikacja React z testami, lintem i CI. Kolejne zadania dokładają do niej funkcje.

## Kontekst

`PLAN.md` (D5) i `AGENTS.md` (środowisko). Zestaw wersji sprawdzono 2026-12-24 na Linuksie z Node 24.24.0: `npm ci`, lint, typecheck, testy i build przeszły. Na Windows jeszcze nie.

## Pliki

| Plik | Zawartość |
|------|-----------|
| `package.json`, `package-lock.json` | skrypty i zależności |
| `.node-version` | `24` |
| `.gitattributes` | `* text=auto eol=lf` oraz `*.png binary` |
| `.gitignore` | `node_modules/`, `dist/`, `.env*`, `*.local`, `cases-kopia-*.json` |
| `tsconfig.json`, `vite.config.ts`, `eslint.config.js` | konfiguracja |
| `index.html`, `src/main.tsx`, `src/style.css` | wejście aplikacji |
| `src/App.tsx`, `src/App.test.tsx`, `src/test/setup.ts` | ekran i test |
| `.github/workflows/ci.yml` | CI |

Reszta pozostaje nietknięta.

## Ograniczenia

- Zależności: `react@19`, `react-dom@19`.
- Zależności deweloperskie: `vite@8`, `@vitejs/plugin-react@6`, `vitest@5`, `jsdom@31`, `typescript@~6.0.3`, `eslint@10`, `@eslint/js@10`, `typescript-eslint@8`, `eslint-plugin-react-hooks@7`, `globals@17`, `@testing-library/react@16`, `@testing-library/dom@10`, `@types/react@19`, `@types/react-dom@19`.
- Bez modelu danych, zapisu i routera. To zakres T02 i dalszych.

## Kroki

- [ ] **1. Konfiguracja.** Utwórz pliki konfiguracyjne i zainstaluj zależności.
  - Skrypty: `dev` → `vite`, `build` → `vite build`, `preview` → `vite preview`, `test` → `vitest run`, `lint` → `eslint .`, `typecheck` → `tsc --noEmit`.
  - `tsconfig.json`: `strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `noEmit`, `jsx: react-jsx`, `moduleResolution: bundler`, `allowImportingTsExtensions`, `types: ["vite/client"]`.
  - `vite.config.ts`: `base: './'`, środowisko testów `jsdom`, `setupFiles: './src/test/setup.ts'`.
  - `src/test/setup.ts`: `afterEach(cleanup)`.
- [ ] **2. Test.** W `src/App.test.tsx`, „pokazuje nagłówek i pusty stan”:
  ```tsx
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Cases');
  expect(screen.getByText('Nie masz jeszcze żadnych spraw.')).toBeDefined();
  ```
  `npm test` kończy się błędem, bo `App` nie istnieje.
- [ ] **3. Aplikacja.** `export function App()` w `src/App.tsx` pokazuje oba teksty. `src/main.tsx` renderuje ją w `#root` i rzuca czytelny błąd, gdy elementu brak. `index.html` ma `lang="pl"`, viewport i tytuł „Cases”. Styl: font systemowy, treść do 40rem, jasny i ciemny motyw według systemu. `npm test` przechodzi.
- [ ] **4. CI.** Na `pull_request` i `push` do `main`, na `ubuntu-latest`, Node z `.node-version`: `npm ci`, lint, typecheck, testy, build.
- [ ] **5. PR.** Commit, push gałęzi, PR z raportem. Merguje Człowiek.

## Kryteria akceptacji

- [ ] `npm ci` przechodzi na czystym klonie.
- [ ] Lint, typecheck, testy i build kończą się bez błędów, lokalnie i w CI.
- [ ] `npm run dev` pokazuje nagłówek „Cases” i pusty stan, a konsola przeglądarki nie ma błędów.
- [ ] `git ls-files --eol` nie pokazuje `i/crlf` ani `i/mixed`.
- [ ] Człowiek uruchomił `npm ci` i `npm run dev` na Windows w PowerShell 5.1.

## Na co uważać w review

- **Binaria `.node`:** `package-lock.json` zawiera warianty dla Windows i Linuksa. Brak któregoś psuje CI albo komputer Człowieka.
- **TypeScript:** wersja zostaje w zakresie `~6.0.3`; 7.x łamie wymagania `typescript-eslint`.
- **Szerokość 320 px:** treść nie wymaga przewijania w bok.
