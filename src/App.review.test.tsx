import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { App } from './App.tsx';
import type { Case } from './domain/case.ts';
import { loadCases, saveCases } from './storage/local.ts';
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

const statusText = () => screen.getByRole('status').textContent;
const alertText = () => screen.queryByRole('alert')?.textContent;
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
function saved(): Case[] {
  const result = loadCases();
  if (!result.ok) throw new Error(result.reason);
  return result.cases;
}
const GONE = 'Ta sprawa zmieniła się w innej karcie. Lista jest już aktualna.';

describe('przegląd jednym kliknięciem', () => {
  test('„Zostaw” zmienia tylko datę przeglądu, a komunikat ją podaje', () => {
    const item = due('Auto', { note: 'x', urgent: true });
    saveCases([item]);
    render(<App />);
    inBar('Zostaw: Auto');
    expect(saved()).toEqual([{ ...item, reviewOn: '2026-12-31' }]);
    expect(statusText()).toBe('Zostawiono „Auto”. Następne sprawdzenie: 31.12.2026.');
    expect(document.activeElement?.textContent).toBe(statusText());
    expect(queryBar()).toBeNull();
  });

  test('„Zostaw” przy bliskim terminie ukrywa sprawę do jutra', () => {
    saveCases([due('Prąd', { dueOn: '2026-12-25' })]);
    render(<App />);
    inBar('Zostaw: Prąd');
    expect(statusText()).toBe('Zostawiono „Prąd”. Następne sprawdzenie: 25.12.2026.');
    expect(queryBar()).toBeNull();
  });

  test('przeniesienie to jedno kliknięcie w nazwę miejsca', () => {
    saveCases([due('Język')]);
    render(<App />);
    expect(bar().queryByRole('button', { name: 'Przenieś do „Do załatwienia”: Język' })).toBeNull();
    inBar('Przenieś do „Długoterminowe”: Język');
    expect(saved()).toEqual([make('Język', { stage: 'longterm', reviewOn: '2027-01-23' })]);
    expect(statusText()).toBe('Przeniesiono „Język” do „Długoterminowe”.');
    expect(document.activeElement?.textContent).toBe(statusText());
  });

  test('„Zamknij” i „Cofnij”: sprawa wraca na listę, a nie do paska', () => {
    saveCases([due('Auto')]);
    render(<App />);
    inBar('Zamknij: Auto');
    expect(statusText()).toBe('Zamknięto „Auto”.');
    expect(queryBar()).toBeNull();
    click('Cofnij');
    expect(titlesUnder('Do załatwienia (1)')).toEqual(['Auto']);
    expect(queryBar()).toBeNull();
  });

  test.each(['Zostaw: Auto', 'Zamknij: Auto', 'Przenieś do „Teraz”: Auto'])(
    'nieudany zapis po „%s”: komunikat, a sprawa zostaje w pasku',
    (name) => {
      saveCases([due('Auto')]);
      render(<App />);
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Brak miejsca', 'QuotaExceededError');
      });
      inBar(name);
      expect(alertText()).toBe('Nie udało się zapisać zmiany. Sprawa zostaje tam, gdzie była.');
      expect(barContent()).toEqual(['Do sprawdzenia (1)', 'Auto']);
      expect(saved()).toEqual([due('Auto')]);
    },
  );
});

describe('przeniesienie do pełnego „Teraz”', () => {
  const FIVE = ['A', 'B', 'C', 'D', 'E'];
  const five = () => FIVE.map((title) => make(title, { stage: 'now' }));
  const QUESTION = '„Teraz” jest pełne (limit 5). Którą sprawę odłożyć do „Do załatwienia”?';
  const questions = () => screen.queryAllByRole('group', { name: QUESTION });
  const choices = () => questions().map((group) => within(group).getAllByRole('button').map((b) => b.textContent));

  test('pyta, a wybór odkłada jedną sprawę i przenosi drugą w jednym zapisie', () => {
    const before = [...five(), due('Auto')];
    saveCases(before);
    render(<App />);
    inBar('Przenieś do „Teraz”: Auto');
    expect(choices()).toEqual([FIVE]);
    expect(saved()).toEqual(before);

    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    inBar('C');
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(titlesUnder('Teraz (5 z 5)')).toEqual(['A', 'B', 'D', 'E', 'Auto']);
    expect(titlesUnder('Do załatwienia (1)')).toEqual(['C']);
    expect(statusText()).toBe('Przeniesiono „Auto” do „Teraz”.');
  });

  test('„Nie przenoś” chowa pytanie, nic nie zapisuje i oddaje fokus', () => {
    const before = [...five(), due('Auto')];
    saveCases(before);
    render(<App />);
    inBar('Przenieś do „Teraz”: Auto');
    inBar('Nie przenoś');
    expect(questions()).toEqual([]);
    expect(saved()).toEqual(before);
    expect(document.activeElement).toBe(bar().getByRole('button', { name: 'Przenieś do „Teraz”: Auto' }));
  });

  test('naraz jest jedno pytanie, a inna czynność je chowa', () => {
    saveCases([...five(), due('Auto'), due('Bank'), due('Prąd')]);
    render(<App />);
    inBar('Przenieś do „Teraz”: Auto');
    inBar('Przenieś do „Teraz”: Bank');
    expect(questions()).toHaveLength(1);
    inBar('A');
    expect(titlesUnder('Teraz (5 z 5)')).toEqual(['B', 'C', 'D', 'E', 'Bank']);

    inBar('Przenieś do „Teraz”: Auto');
    inBar('Zostaw: Prąd');
    expect(questions()).toEqual([]);
  });

  test('wybrana sprawa zniknęła w drugiej karcie: pytanie zostaje z aktualną listą', () => {
    saveCases([...five(), due('Auto')]);
    render(<App />);
    inBar('Przenieś do „Teraz”: Auto');
    const changed = [...five().slice(1), make('Nowa', { stage: 'now' }), due('Auto')];
    saveCases(changed);
    inBar('A');
    expect(choices()).toEqual([['B', 'C', 'D', 'E', 'Nowa']]);
    expect(saved()).toEqual(changed);
  });
});

describe('nowy dzień i dwie karty', () => {
  test.each([
    ['focus', () => window.dispatchEvent(new Event('focus'))],
    ['visibilitychange', () => document.dispatchEvent(new Event('visibilitychange'))],
  ])('po %s pasek zna nową datę, a rozpoczęta edycja zostaje', (_event, comeBack) => {
    saveCases([make('Auto', { reviewOn: '2026-12-25', dueOn: '2027-01-15' })]);
    render(<App />);
    expect(queryBar()).toBeNull();
    click('Edytuj: Auto');
    fireEvent.change(screen.getByLabelText('Notatka'), { target: { value: 'piszę' } });
    vi.setSystemTime(new Date('2026-12-25T08:00:00.000Z'));
    act(() => {
      comeBack();
    });
    expect(barContent()).toEqual(['Do sprawdzenia (1)', 'Auto']);
    expect(screen.getByLabelText<HTMLTextAreaElement>('Notatka').value).toBe('piszę');
  });

  test('zmiana danych też odświeża datę', () => {
    saveCases([make('Auto', { reviewOn: '2026-12-25' }), make('Bank')]);
    render(<App />);
    vi.setSystemTime(new Date('2026-12-25T08:00:00.000Z'));
    click('Zamknij: Bank');
    expect(barContent()).toEqual(['Do sprawdzenia (1)', 'Auto']);
  });

  test.each(['Zostaw: Auto', 'Przenieś do „Długoterminowe”: Auto'])(
    'sprawa zamknięta w drugiej karcie: „%s” jej nie otwiera',
    (name) => {
      saveCases([due('Auto')]);
      render(<App />);
      const closed = [due('Auto', { closedAt: '2026-12-24T10:00:00.000Z' })];
      saveCases(closed);
      inBar(name);
      expect(alertText()).toBe(GONE);
      expect(saved()).toEqual(closed);
    },
  );

  test.each(['Zostaw: Auto', 'Przenieś do „Długoterminowe”: Auto'])(
    'notatka zmieniona w drugiej karcie: „%s” jej nie cofa',
    (name) => {
      saveCases([due('Auto')]);
      render(<App />);
      saveCases([due('Auto', { note: 'z drugiej karty' })]);
      inBar(name);
      expect(saved()[0]?.note).toBe('z drugiej karty');
    },
  );
});
