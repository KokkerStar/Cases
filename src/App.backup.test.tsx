import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { App } from './App.tsx';
import type { Case } from './domain/case.ts';
import { parseBackup, serializeBackup } from './storage/format.ts';
import { BACKUP_KEY, loadCases, saveCases, saveLastBackup, STORAGE_KEY } from './storage/local.ts';
import { make, titlesIn } from './test/helpers.ts';

const SAVED_AT = '2026-12-20T10:00:00.000Z';
let downloads: { name: string; file: Blob }[] = [];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T12:00:00.000Z') });
  downloads = [];
  let file: Blob | null = null;
  vi.spyOn(URL, 'createObjectURL').mockImplementation((source) => {
    file = source instanceof Blob ? source : null;
    return 'blob:test';
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    if (file !== null) downloads.push({ name: this.download, file });
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });
const click = (name: string) => fireEvent.click(button(name));
const settings = () => screen.queryByRole('dialog', { name: 'Ustawienia' });
const openSettings = () => click('Ustawienia');
/** Kopia jest tylko w ustawieniach, więc trzeba je najpierw otworzyć. */
const section = () => {
  const dialog = within(screen.getByRole('dialog', { name: 'Ustawienia' }));
  return within(dialog.getByRole('region', { name: 'Kopia zapasowa' }));
};
const status = () => screen.getByRole('status').textContent;
const alertText = () => screen.queryByRole('alert')?.textContent;
const notice = () => screen.getByRole('status').parentElement;
const rawData = () => localStorage.getItem(STORAGE_KEY);

function savedTitles() {
  const result = loadCases();
  return result.ok ? result.cases.map((item) => item.title) : result.reason;
}

function choose(file: File) {
  openSettings();
  fireEvent.change(screen.getByLabelText('Plik z kopią'), { target: { files: [file] } });
}
const backupFile = (cases: readonly Case[]) => new File([serializeBackup(cases, SAVED_AT)], 'kopia.json');

async function openQuestion(file: File) {
  choose(file);
  return within(await screen.findByRole('dialog', { name: 'Wczytać kopię?' }));
}

function breakStorage() {
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Brak miejsca', 'QuotaExceededError');
  });
}

const CLOSED = { closedAt: '2026-12-20T10:00:00.000Z' };
const OLD_REMINDER = 'Ostatnia kopia spraw ma ponad 30 dni.';
const FIRST_REMINDER = 'Nie masz jeszcze kopii spraw.';

describe('ustawienia', () => {
  test('kopia jest dopiero w oknie, a „Zamknij” oddaje fokus', () => {
    saveCases([make('Raport')]);
    render(<App />);
    expect(settings()).toBeNull();
    expect(screen.queryByText('Kopia zapasowa')).toBeNull();
    openSettings();
    expect(section().getAllByRole('button').map((item) => item.textContent)).toEqual(['Pobierz kopię', 'Wczytaj kopię']);
    click('Zamknij');
    expect(settings()).toBeNull();
    expect(document.activeElement).toBe(button('Ustawienia'));
  });
});

describe('pobranie', () => {
  test('plik zawiera wszystkie sprawy, także zamkniętą i dodaną w innej karcie', async () => {
    saveCases([make('Raport')]);
    render(<App />);
    const all = [make('Raport'), make('Auto', CLOSED), make('Z drugiej karty')];
    saveCases(all);
    openSettings();
    click('Pobierz kopię');
    expect(downloads.map(({ name }) => name)).toEqual(['cases-kopia-2026-12-24.json']);
    expect(parseBackup((await downloads[0]?.file.text()) ?? '')).toEqual({
      ok: true,
      cases: all,
      exportedAt: '2026-12-24T12:00:00.000Z',
    });
    expect(status()).toBe(
      'Kopia trafiła do pobierania: cases-kopia-2026-12-24.json. Sprawdź, czy jest w folderze z pobranymi plikami.',
    );
    expect(settings()).toBeNull();
    expect(document.activeElement).toBe(notice());
  });

  test('pierwsze przypomnienie znika po pobraniu, a sekcja pokazuje datę', () => {
    saveCases([make('Raport')]);
    render(<App />);
    expect(screen.getByText(FIRST_REMINDER)).toBeDefined();
    expect(settings()).toBeNull();
    openSettings();
    expect(section().getByText('Nie masz jeszcze kopii.')).toBeDefined();
    click('Zamknij');
    click('Pobierz kopię teraz');
    expect(downloads).toHaveLength(1);
    expect(screen.queryByText(FIRST_REMINDER)).toBeNull();
    openSettings();
    expect(section().getByText('Ostatnia kopia: 24.12.2026')).toBeDefined();
  });

  test('stara kopia: przypomnienie znika też, gdy kopię pobierze inna karta', () => {
    saveCases([make('Raport')]);
    saveLastBackup('2026-11-20T10:00:00.000Z');
    render(<App />);
    expect(screen.getByText(OLD_REMINDER)).toBeDefined();
    saveLastBackup('2026-12-24T10:00:00.000Z');
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: BACKUP_KEY }));
    });
    expect(screen.queryByText(OLD_REMINDER)).toBeNull();
  });

  test('bez spraw nie ma czego pobrać', () => {
    render(<App />);
    openSettings();
    expect(button('Pobierz kopię').disabled).toBe(true);
    expect(button('Wczytaj kopię').disabled).toBe(false);
  });

  test('dane uszkodzone już po otwarciu: nic się nie pobiera, a ekran podaje przyczynę', () => {
    saveCases([make('Raport')]);
    render(<App />);
    localStorage.setItem(STORAGE_KEY, '{');
    openSettings();
    click('Pobierz kopię');
    expect(downloads).toEqual([]);
    expect(localStorage.getItem(BACKUP_KEY)).toBeNull();
    expect(alertText()).toContain('zapisane dane są uszkodzone');
    openSettings();
    expect(button('Pobierz kopię').disabled).toBe(true);
  });

  test('zablokowany zapis wyłącza oba przyciski', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Zablokowane', 'SecurityError');
    });
    render(<App />);
    openSettings();
    expect(button('Pobierz kopię').disabled).toBe(true);
    expect(button('Wczytaj kopię').disabled).toBe(true);
    vi.restoreAllMocks();
  });

  test('prośba o trwały zapis dopiero po pobraniu, a zgoda zmienia opis', async () => {
    const persist = vi.fn(() => Promise.resolve(true));
    vi.stubGlobal('navigator', { storage: { persisted: () => Promise.resolve(false), persist } });
    saveCases([make('Raport')]);
    render(<App />);
    openSettings();
    expect(section().getByText(/Przeglądarka może usunąć dane/)).toBeDefined();
    expect(persist).not.toHaveBeenCalled();
    click('Pobierz kopię');
    openSettings();
    expect(await section().findByText('Przeglądarka nie usunie tych danych sama.')).toBeDefined();
    expect(persist).toHaveBeenCalledTimes(1);
  });
});

describe('wczytanie', () => {
  test('okno mówi, co się stanie, a samo wybranie pliku i „Anuluj” niczego nie zmieniają', async () => {
    saveCases([make('Raport'), make('Auto', CLOSED), make('Bank')]);
    const before = rawData();
    render(<App />);
    const question = await openQuestion(backupFile([make('Raport'), make('Język', CLOSED)]));
    expect(question.getByText('Plik: kopia.json, zapisany 20.12.2026')).toBeDefined();
    expect(question.getByText('Sprawy w kopii: 2, w tym zamknięte: 1')).toBeDefined();
    expect(question.getByText('Sprawy w aplikacji: 3, w tym zamknięte: 1')).toBeDefined();
    expect(question.getByText('Obecne sprawy, których nie ma w kopii: 2. Znikną po wczytaniu.')).toBeDefined();

    fireEvent.click(question.getByRole('button', { name: 'Anuluj' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(rawData()).toBe(before);
    expect(localStorage.getItem(BACKUP_KEY)).toBeNull();
    expect(document.activeElement).toBe(button('Ustawienia'));
  });

  test('kopia ze wszystkimi obecnymi sprawami nie straszy znikaniem', async () => {
    saveCases([make('Raport')]);
    render(<App />);
    const question = await openQuestion(backupFile([make('Raport'), make('Auto')]));
    expect(question.queryByText(/Znikną/)).toBeNull();
  });

  test('potwierdzenie zastępuje sprawy, a „Cofnij” przywraca je razem z datą kopii', async () => {
    saveCases([make('Raport'), make('Bank')]);
    saveLastBackup('2026-12-10T10:00:00.000Z');
    const before = rawData();
    render(<App />);
    const question = await openQuestion(backupFile([make('Auto')]));
    fireEvent.click(question.getByRole('button', { name: 'Zastąp sprawy kopią' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(titlesIn('todo')).toEqual(['Auto']);
    expect(savedTitles()).toEqual(['Auto']);
    expect(status()).toBe('Wczytano kopię. Liczba spraw: 1.');
    expect(document.activeElement).toBe(notice());
    openSettings();
    expect(section().getByText('Ostatnia kopia: 24.12.2026')).toBeDefined();
    click('Zamknij');

    click('Cofnij');
    expect(rawData()).toBe(before);
    expect(titlesIn('todo')).toEqual(['Raport', 'Bank']);
    expect(status()).toBe('Cofnięto wczytanie kopii. Poprzednie dane wróciły.');
    openSettings();
    expect(section().getByText('Ostatnia kopia: 10.12.2026')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Cofnij' })).toBeNull();
  });

  test('„Cofnij” nie kasuje zmian z innej karty', async () => {
    saveCases([make('Raport')]);
    render(<App />);
    const question = await openQuestion(backupFile([make('Auto')]));
    fireEvent.click(question.getByRole('button', { name: 'Zastąp sprawy kopią' }));
    saveCases([make('Auto'), make('Z drugiej karty')]);
    click('Cofnij');
    expect(savedTitles()).toEqual(['Auto', 'Z drugiej karty']);
    expect(titlesIn('todo')).toEqual(['Auto', 'Z drugiej karty']);
    expect(alertText()).toBe('Sprawy zmieniły się w innej karcie, więc nie cofnięto wczytania.');
  });

  test('zmiana w innej karcie przy otwartym oknie: nowe liczby i drugie potwierdzenie', async () => {
    saveCases([make('Raport')]);
    render(<App />);
    const question = await openQuestion(backupFile([make('Auto')]));
    saveCases([make('Raport'), make('Z drugiej karty')]);
    fireEvent.click(question.getByRole('button', { name: 'Zastąp sprawy kopią' }));
    expect(savedTitles()).toEqual(['Raport', 'Z drugiej karty']);
    expect(question.getByRole('alert').textContent).toBe(
      'Sprawy zmieniły się w innej karcie. Sprawdź nowe liczby i potwierdź jeszcze raz.',
    );
    expect(question.getByText('Sprawy w aplikacji: 2, w tym zamknięte: 0')).toBeDefined();
    fireEvent.click(question.getByRole('button', { name: 'Zastąp sprawy kopią' }));
    expect(savedTitles()).toEqual(['Auto']);
  });

  test('z okna można najpierw pobrać obecne sprawy', async () => {
    saveCases([make('Raport')]);
    render(<App />);
    const question = await openQuestion(backupFile([make('Auto')]));
    fireEvent.click(question.getByRole('button', { name: 'Pobierz obecne sprawy' }));
    expect(downloads[0]?.name).toBe('cases-kopia-2026-12-24.json');
    expect(parseBackup((await downloads[0]?.file.text()) ?? '')).toMatchObject({ cases: [make('Raport')] });
    expect(screen.getByRole('dialog')).toBeDefined();
    expect(savedTitles()).toEqual(['Raport']);
  });

  test('brak miejsca: wyjaśnienie w oknie, a sprawy zostają', async () => {
    saveCases([make('Raport')]);
    render(<App />);
    const question = await openQuestion(backupFile([make('Auto')]));
    breakStorage();
    fireEvent.click(question.getByRole('button', { name: 'Zastąp sprawy kopią' }));
    expect(question.getByRole('alert').textContent).toBe(
      'Nie udało się wczytać kopii. Obecne dane zostają bez zmian. Możliwe, że w przeglądarce brakuje miejsca.',
    );
    expect(savedTitles()).toEqual(['Raport']);
  });

  const BAD_FILE = 'Ten plik nie jest poprawną kopią Cases. Obecne dane zostają bez zmian.';
  const unreadable = new File(['{}'], 'zablokowany.json');
  unreadable.text = () => Promise.reject(new DOMException('Brak dostępu', 'NotReadableError'));
  const huge = new File(['{}'], 'film.json');
  Object.defineProperty(huge, 'size', { value: 10 * 1024 * 1024 + 1 });
  huge.text = () => Promise.reject(new Error('Za dużego pliku nie wolno czytać'));

  test.each([
    ['zwykły tekst', new File(['lista zakupów'], 'a.txt'), BAD_FILE],
    ['ponad 10 MB', huge, BAD_FILE],
    [
      'nowsza wersja',
      new File(['{"schemaVersion":2,"cases":[]}'], 'b.json'),
      'Tę kopię zapisała nowsza wersja Cases. Odśwież stronę i spróbuj ponownie. Obecne dane zostają bez zmian.',
    ],
    ['nie do odczytania', unreadable, 'Nie udało się odczytać pliku. Obecne dane zostają bez zmian.'],
  ])('%s: komunikat bez okna, sprawy zostają', async (_name, file, text) => {
    saveCases([make('Raport')]);
    render(<App />);
    choose(file);
    await waitFor(() => expect(alertText()).toBe(text));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(savedTitles()).toEqual(['Raport']);
    expect(document.activeElement).toBe(notice());
  });
});

describe('wczytanie w miejsce danych, których aplikacja nie rozumie', () => {
  test.each([
    ['uszkodzone', '{"schemaVersion":1,"cases":[{"title":"Zażółć'],
    ['z nowszej wersji', '{"schemaVersion":2,"cases":[]}'],
  ])('%s: ostrzeżenie, pobranie surowej treści, zastąpienie i cofnięcie', async (_name, raw) => {
    localStorage.setItem(STORAGE_KEY, raw);
    render(<App />);
    const problem = alertText();
    const question = await openQuestion(backupFile([make('Auto')]));
    expect(question.getByText(/Obecnych danych nie da się odczytać\./)).toBeDefined();
    expect(question.queryByText(/Sprawy w aplikacji/)).toBeNull();
    expect(question.queryByText(/odśwież stronę/) !== null).toBe(raw.includes('"schemaVersion":2'));

    fireEvent.click(question.getByRole('button', { name: 'Pobierz obecne dane' }));
    expect(downloads[0]?.name).toBe('cases-surowe-dane.txt');
    expect(await downloads[0]?.file.text()).toBe(raw);
    expect(localStorage.getItem(BACKUP_KEY)).toBeNull();
    expect(rawData()).toBe(raw);

    fireEvent.click(question.getByRole('button', { name: 'Zastąp dane kopią' }));
    expect(titlesIn('todo')).toEqual(['Auto']);
    expect(alertText()).toBeUndefined();

    click('Cofnij');
    expect(rawData()).toBe(raw);
    expect(alertText()).toBe(problem);
  });
});
