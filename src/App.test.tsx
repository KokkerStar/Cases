import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { App } from './App.tsx';
import type { Case } from './domain/case.ts';
import { saveCases } from './storage/local.ts';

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
