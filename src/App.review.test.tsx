import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { App } from './App.tsx';
import type { Case } from './domain/case.ts';
import { saveCases } from './storage/local.ts';
import { make, titlesUnder } from './test/helpers.ts';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T12:00:00.000Z') });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

/** Sprawa, której przegląd właśnie wypada. */
const due = (title: string, changes: Partial<Case> = {}) => make(title, { reviewOn: '2026-12-24', ...changes });
const queryBar = () => screen.queryByRole('region', { name: /^Do sprawdzenia/ });
const bar = () => within(screen.getByRole('region', { name: /^Do sprawdzenia/ }));
/** Nagłówek, sprawy i „jeszcze N” z paska. null, gdy paska nie ma. */
function barContent() {
  if (queryBar() === null) return null;
  const titles = bar()
    .getAllByRole('button', { name: /^Zostaw: / })
    .map((button) => (button.getAttribute('aria-label') ?? '').replace('Zostaw: ', ''));
  return [bar().getByRole('heading').textContent, ...titles, ...bar().queryAllByText(/^i jeszcze/).map((p) => p.textContent)];
}
const inBar = (name: string) => fireEvent.click(bar().getByRole('button', { name }));

describe('pasek', () => {
  test('nie ma go bez spraw do sprawdzenia, a „Teraz” do niego nie trafia', () => {
    saveCases([make('Auto'), due('Raport', { stage: 'now' })]);
    render(<App />);
    expect(queryBar()).toBeNull();
  });

  test('pokazuje 5 pierwszych spraw i liczbę pozostałych, a następna wchodzi po załatwieniu', () => {
    saveCases(['1', '2', '3', '4', '5', '6', '7'].map((title) => due(title)));
    render(<App />);
    expect(barContent()).toEqual(['Do sprawdzenia (7)', '1', '2', '3', '4', '5', 'i jeszcze 2']);
    expect(titlesUnder('Do załatwienia (7)')).toHaveLength(7);
    inBar('Zostaw: 1');
    expect(barContent()).toEqual(['Do sprawdzenia (6)', '2', '3', '4', '5', '6', 'i jeszcze 1']);
    expect(titlesUnder('Do załatwienia (7)')).toHaveLength(7);
  });

  test('sprawa po terminie jest wyróżniona w pasku i na liście, a termin dziś nie', () => {
    saveCases([
      due('Prąd', { dueOn: '2026-12-20', urgent: true, note: 'Konto' }),
      due('Bank', { stage: 'longterm', dueOn: '2026-12-24' }),
    ]);
    render(<App />);
    expect(bar().getAllByText('Po terminie: 20.12.2026')).toHaveLength(1);
    const list = within(screen.getByRole('region', { name: 'Do załatwienia (1)' }));
    expect(list.getByText('Po terminie: 20.12.2026').tagName).toBe('STRONG');
    expect(list.getByRole('listitem').textContent).toBe('PrądPilne · Po terminie: 20.12.2026 · KontoEdytujZamknij');
    const [first, second] = bar().getAllByRole('listitem');
    expect(first?.textContent).toMatch(/^PrądDo załatwienia · Pilne · Po terminie: 20\.12\.2026 · Konto/);
    expect(second?.textContent).toMatch(/^BankDługoterminowe · Termin: 24\.12\.2026/);
  });
});
