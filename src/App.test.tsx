import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { App } from './App.tsx';
import type { Case } from './domain/case.ts';
import { loadCases, saveCases } from './storage/local.ts';

function make(title: string, changes: Partial<Case> = {}): Case {
  return {
    id: title,
    title,
    note: '',
    stage: 'todo',
    urgent: false,
    dueOn: null,
    reviewOn: '2027-01-10',
    createdAt: '2026-12-01T10:00:00.000Z',
    closedAt: null,
    ...changes,
  };
}

/** Teksty spraw pod nagłówkiem o dokładnie takiej treści, np. „Teraz (2 z 5)”. */
function titlesUnder(heading: string): (string | null)[] {
  const section = screen.getByRole('region', { name: heading });
  return within(section).queryAllByRole('listitem').map((item) => item.textContent);
}

afterEach(() => {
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
    ]);
  });

  test('sprawy są pod swoim nagłówkiem, a zamkniętej nie widać', () => {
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
    expect(screen.queryByText('Zamknięta')).toBeNull();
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

  test('szósta sprawa w „Teraz”: odmowa, tekst i wybór zostają', () => {
    const five = ['1', '2', '3', '4', '5'];
    saveCases(five.map((title) => make(title, { stage: 'now' })));
    render(<App />);
    add('Szósta', 'Teraz');
    expect(alertText()).toBe('„Teraz” jest pełne (limit 5). Wybierz inne miejsce.');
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
