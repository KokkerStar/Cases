import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { App } from './App.tsx';
import { loadCases, saveCases, STORAGE_KEY } from './storage/local.ts';
import { make, titlesUnder } from './test/helpers.ts';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T12:00:00.000Z') });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('listy', () => {
  test('pusty zapis: nagłówek, pusty stan i trzy puste listy', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Cases');
    expect(screen.getByText('Nie masz jeszcze żadnych spraw.')).toBeDefined();
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Teraz (0 z 5)',
      'Do załatwienia (0)',
      'Długoterminowe (0)',
      'Kopia zapasowa',
    ]);
  });

  test('sprawy są pod swoim nagłówkiem, a zamknięta jest w zwiniętej sekcji', () => {
    saveCases([
      make('Raport', { stage: 'now' }),
      make('Auto'),
      make('Bank', { urgent: true }),
      make('Język', { stage: 'longterm' }),
      make('Zamknięta', { closedAt: '2026-12-20T10:00:00.000Z' }),
    ]);
    render(<App />);
    expect(titlesUnder('Teraz (1 z 5)')).toEqual(['Raport']);
    expect(titlesUnder('Do załatwienia (2)')).toEqual(['Bank', 'Auto']);
    expect(titlesUnder('Długoterminowe (1)')).toEqual(['Język']);
    expect(screen.getByText('Zamknięta').closest('details')?.open).toBe(false);
    expect(screen.queryByText('Nie masz jeszcze żadnych spraw.')).toBeNull();
  });

  test('sześć spraw w „Teraz” widać w całości', () => {
    const six = ['1', '2', '3', '4', '5', '6'];
    saveCases(six.map((title) => make(title, { stage: 'now' })));
    render(<App />);
    expect(titlesUnder('Teraz (6 z 5)')).toEqual(six);
  });
});

const field = () => screen.getByLabelText<HTMLInputElement>('Co trzeba zrobić?');
const place = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name });
const addButton = () => screen.getByRole<HTMLButtonElement>('button', { name: 'Dodaj' });
const alertText = () => screen.queryByRole('alert')?.textContent;
const savedTitles = () => {
  const result = loadCases();
  return result.ok ? result.cases.map((item) => item.title) : result.reason;
};

function add(title: string, stage?: string) {
  if (stage !== undefined) fireEvent.click(place(stage));
  fireEvent.change(field(), { target: { value: title } });
  fireEvent.click(addButton());
}

describe('dodawanie', () => {
  test('nowa sprawa trafia do „Do załatwienia” i do zapisu, a pole czeka na następną', () => {
    render(<App />);
    expect(place('Do załatwienia').checked).toBe(true);
    add('  Kupić bilety ');
    expect(titlesUnder('Do załatwienia (1)')).toEqual(['Kupić bilety']);
    expect(savedTitles()).toEqual(['Kupić bilety']);
    expect(field().value).toBe('');
    expect(document.activeElement).toBe(field());
  });

  test('sprawa trafia w wybrane miejsce, a wybór wraca do „Do załatwienia”', () => {
    render(<App />);
    add('Nauczyć się hiszpańskiego', 'Długoterminowe');
    expect(titlesUnder('Długoterminowe (1)')).toEqual(['Nauczyć się hiszpańskiego']);
    expect(place('Do załatwienia').checked).toBe(true);
  });

  test('same spacje: prośba o treść, nic nie zapisano', () => {
    render(<App />);
    add('   ');
    expect(alertText()).toBe('Wpisz, co trzeba zrobić.');
    expect(savedTitles()).toEqual([]);
  });

  test('szósta sprawa w „Teraz”: pytanie, tekst i wybór zostają', () => {
    const five = ['1', '2', '3', '4', '5'];
    saveCases(five.map((title) => make(title, { stage: 'now' })));
    render(<App />);
    add('Szósta', 'Teraz');
    expect(alertText()).toBe(
      '„Teraz” jest pełne (limit 5). Którą sprawę odłożyć do „Do załatwienia”?',
    );
    expect(field().value).toBe('Szósta');
    expect(place('Teraz').checked).toBe(true);
    expect(savedTitles()).toEqual(five);
  });

  test('brak miejsca: tekst zostaje, sprawy nie ma na liście, udana próba usuwa komunikat', () => {
    render(<App />);
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Brak miejsca', 'QuotaExceededError');
    });
    add('Ważna sprawa');
    expect(alertText()).toBe(
      'Nie udało się zapisać sprawy. Tekst został w polu. Możliwe, że w przeglądarce brakuje miejsca.',
    );
    expect(field().value).toBe('Ważna sprawa');
    expect(titlesUnder('Do załatwienia (0)')).toEqual([]);

    setItem.mockRestore();
    fireEvent.click(addButton());
    expect(titlesUnder('Do załatwienia (1)')).toEqual(['Ważna sprawa']);
    expect(alertText()).toBeUndefined();
  });
});

const CORRUPT_TEXT =
  'Nie udało się odczytać spraw, bo zapisane dane są uszkodzone. Aplikacja niczego nie zmieniła. Pobierz dane, żeby ich nie stracić, a potem wczytaj kopię na dole strony.';
const NEWER_TEXT =
  'Te sprawy zapisała nowsza wersja Cases. Odśwież stronę. Jeśli to nie pomoże, pobierz dane i wczytaj kopię na dole strony.';

describe('problemy z odczytem', () => {
  test.each([
    ['corrupt', '{"schemaVersion":1,"cases":[{"title":"Zażółć', CORRUPT_TEXT],
    ['newer-version', '{"schemaVersion":2,"cases":[]}', NEWER_TEXT],
  ])('%s: komunikat, bez list, a surową treść można pobrać', async (reason, raw, text) => {
    localStorage.setItem(STORAGE_KEY, raw);
    const createObjectURL = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
    const downloads: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(`${this.href} ${this.download}`);
    });
    render(<App />);
    expect(alertText()).toBe(text);
    expect(screen.getAllByRole('region')).toEqual([screen.getByRole('region', { name: 'Kopia zapasowa' })]);
    expect(screen.queryByText('Nie masz jeszcze żadnych spraw.')).toBeNull();
    expect(addButton().disabled).toBe(true);
    // Aplikacja z ekranu głównego nie ma przycisku odświeżania w przeglądarce.
    const refresh = screen.queryAllByRole('button', { name: 'Odśwież stronę' });
    expect(refresh).toHaveLength(reason === 'newer-version' ? 1 : 0);

    fireEvent.click(screen.getByRole('button', { name: 'Pobierz dane' }));
    expect(downloads).toEqual(['blob:test cases-surowe-dane.txt']);
    const file = createObjectURL.mock.calls[0]?.[0];
    if (!(file instanceof Blob)) throw new Error('Pobieranie nie dostało pliku');
    expect(await file.text()).toBe(raw);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
  });

  test('zablokowany zapis: wyjaśnienie bez przycisku pobierania', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Zablokowane', 'SecurityError');
    });
    render(<App />);
    expect(alertText()).toBe(
      'Przeglądarka blokuje zapis danych tej strony. Zezwól na dane witryny w ustawieniach i odśwież stronę.',
    );
    expect(screen.queryByRole('button', { name: 'Pobierz dane' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Odśwież stronę' })).toBeNull();
    expect(addButton().disabled).toBe(true);
    vi.restoreAllMocks();
  });

  test('dane uszkodzone już po otwarciu: tekst zostaje, a uszkodzona treść jest nietknięta', () => {
    render(<App />);
    localStorage.setItem(STORAGE_KEY, '{');
    add('Ważna sprawa');
    expect(alertText()).toBe(CORRUPT_TEXT);
    expect(field().value).toBe('Ważna sprawa');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{');
  });
});

describe('dwie karty', () => {
  test('sprawa z drugiej karty pojawia się sama, a rozpoczęty tekst zostaje', () => {
    render(<App />);
    fireEvent.change(field(), { target: { value: 'Piszę wł' } });
    saveCases([make('Z drugiej karty')]);
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
    });
    expect(titlesUnder('Do załatwienia (1)')).toEqual(['Z drugiej karty']);
    expect(field().value).toBe('Piszę wł');
  });

  test('dodanie nie kasuje sprawy, o której ta karta jeszcze nie wie', () => {
    render(<App />);
    saveCases([make('Z drugiej karty')]);
    add('Moja');
    expect(savedTitles()).toEqual(['Z drugiej karty', 'Moja']);
    expect(titlesUnder('Do załatwienia (2)')).toEqual(['Z drugiej karty', 'Moja']);
  });
});
