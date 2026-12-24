import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { App } from './App.tsx';
import type { Case } from './domain/case.ts';
import { loadCases, saveCases, STORAGE_KEY } from './storage/local.ts';
import { make, titlesIn } from './test/helpers.ts';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T12:00:00.000Z') });
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const dialog = () => within(screen.getByRole('dialog', { name: 'Edycja sprawy' }));
const isEditing = () => screen.queryByRole('dialog') !== null;
const input = (label: string) => dialog().getByLabelText<HTMLInputElement>(label);
const type = (label: string, value: string) => fireEvent.change(input(label), { target: { value } });
const pick = (label: string) => fireEvent.click(input(label));
const save = () => fireEvent.click(dialog().getByRole('button', { name: 'Zapisz' }));
const alertText = () => screen.queryByRole('alert')?.textContent;

function saved(): Case[] {
  const result = loadCases();
  if (!result.ok) throw new Error(result.reason);
  return result.cases;
}
const savedCase = (id: string) => saved().find((item) => item.id === id);

function breakStorage() {
  return vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Brak miejsca', 'QuotaExceededError');
  });
}

describe('lista', () => {
  test('miejsce, pilność, termin i notatka są przy sprawie, a bez nich jest samo miejsce', () => {
    saveCases([make('Raport', { urgent: true, dueOn: '2027-01-15', note: 'Dla szefa' }), make('Auto')]);
    render(<App />);
    const [first, second] = screen.getAllByRole('listitem');
    expect(first?.textContent).toBe('RaportDo załatwienia Pilne · Termin: 15.01.2027 · Dla szefaEdytujZamknij');
    expect(second?.textContent).toBe('AutoDo załatwienia EdytujZamknij');
  });
});

describe('edycja', () => {
  test('zmiana wszystkich pól jest na liście i w zapisie', () => {
    saveCases([make('Raport')]);
    render(<App />);
    click('Edytuj: Raport');
    expect(input('Treść').value).toBe('Raport');
    expect(dialog().getByRole('group', { name: 'Status' })).toBeDefined();
    expect(input('Do załatwienia').checked).toBe(true);
    type('Treść', ' Raport roczny ');
    pick('Długoterminowe');
    pick('Pilne');
    type('Termin', '2027-01-15');
    type('Notatka', 'Dwie\nlinie');
    save();
    expect(isEditing()).toBe(false);
    expect(titlesIn('longterm')).toEqual(['Raport roczny']);
    expect(saved()).toEqual([
      make('Raport', {
        title: 'Raport roczny',
        stage: 'longterm',
        urgent: true,
        dueOn: '2027-01-15',
        note: 'Dwie\nlinie',
        reviewOn: '2027-01-12',
      }),
    ]);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Edytuj: Raport roczny' }));
  });

  test('zmiana miejsca zmienia znacznik i pozycję, a fokus zostaje na sprawie', () => {
    saveCases([make('Auto'), make('Język', { stage: 'longterm' })]);
    render(<App />);
    const rows = () => screen.getAllByRole('listitem').map((row) => row.textContent);
    expect(rows()).toEqual(['AutoDo załatwienia EdytujZamknij', 'JęzykDługoterminowe EdytujZamknij']);
    click('Edytuj: Język');
    pick('Teraz');
    save();
    expect(rows()).toEqual(['JęzykTeraz EdytujZamknij', 'AutoDo załatwienia EdytujZamknij']);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Edytuj: Język' }));
  });

  test('okno pokazuje obecne wartości, a wyczyszczony termin znika', () => {
    saveCases([make('Raport', { urgent: true, dueOn: '2027-01-15', note: 'Dla szefa' })]);
    render(<App />);
    click('Edytuj: Raport');
    expect([input('Pilne').checked, input('Termin').value, input('Notatka').value]).toEqual([
      true,
      '2027-01-15',
      'Dla szefa',
    ]);
    type('Termin', '');
    save();
    expect(savedCase('Raport')?.dueOn).toBeNull();
  });

  test('zapis bez zmian nie przesuwa przeglądu', () => {
    saveCases([make('Raport')]);
    render(<App />);
    click('Edytuj: Raport');
    save();
    expect(isEditing()).toBe(false);
    expect(saved()).toEqual([make('Raport')]);
  });

  test('„Anuluj” i zamknięcie okna odrzucają zmiany', () => {
    saveCases([make('Raport')]);
    render(<App />);
    click('Edytuj: Raport');
    type('Treść', 'Inna');
    click('Anuluj');
    expect(isEditing()).toBe(false);
    click('Edytuj: Raport');
    expect(input('Treść').value).toBe('Raport');
    type('Treść', 'Inna');
    fireEvent(screen.getByRole('dialog'), new Event('close'));
    expect(isEditing()).toBe(false);
    expect(saved()).toEqual([make('Raport')]);
  });

  test('pusta treść: prośba o treść, nic nie zapisano', () => {
    saveCases([make('Raport')]);
    render(<App />);
    click('Edytuj: Raport');
    type('Treść', '  ');
    save();
    expect(alertText()).toBe('Wpisz treść sprawy.');
    expect(saved()).toEqual([make('Raport')]);
  });

  test('brak miejsca w przeglądarce: okno i wpisany tekst zostają', () => {
    saveCases([make('Raport')]);
    render(<App />);
    breakStorage();
    click('Edytuj: Raport');
    type('Notatka', 'Ważne');
    save();
    expect(alertText()).toBe(
      'Nie udało się zapisać zmian. Są nadal w tym oknie. Możliwe, że w przeglądarce brakuje miejsca.',
    );
    expect(input('Notatka').value).toBe('Ważne');
    expect(saved()).toEqual([make('Raport')]);
  });
});

const FIVE = ['A', 'B', 'C', 'D', 'E'];
const five = () => FIVE.map((title) => make(title, { stage: 'now' }));
const QUESTION = '„Teraz” jest pełne (limit 5). Którą sprawę odłożyć do „Do załatwienia”?';
const choices = () =>
  within(screen.getByRole('group', { name: QUESTION })).getAllByRole('button').map((button) => button.textContent);
const postpone = (title: string) =>
  fireEvent.click(within(screen.getByRole('group', { name: QUESTION })).getByRole('button', { name: title }));

describe('pełne „Teraz”', () => {
  function addToNow(title: string) {
    fireEvent.change(screen.getByLabelText('Co trzeba zrobić?'), { target: { value: title } });
    fireEvent.click(screen.getByRole('radio', { name: 'Teraz' }));
    click('Dodaj');
  }

  test('szybkie dodanie pyta, a wybór odkłada jedną sprawę i dodaje nową', () => {
    saveCases(five());
    render(<App />);
    addToNow('Szósta');
    expect(alertText()).toBe(QUESTION);
    expect(choices()).toEqual(FIVE);
    expect(saved()).toEqual(five());

    postpone('C');
    expect(titlesIn('now')).toEqual(['A', 'B', 'D', 'E', 'Szósta']);
    expect(titlesIn('todo')).toEqual(['C']);
    expect(savedCase('C')?.reviewOn).toBe('2026-12-31');
    expect(screen.getByLabelText<HTMLInputElement>('Co trzeba zrobić?').value).toBe('');
    expect(alertText()).toBeUndefined();
  });

  test('przeniesienie w edycji pyta tak samo i zapisuje całość naraz', () => {
    saveCases([...five(), make('Auto')]);
    render(<App />);
    click('Edytuj: Auto');
    pick('Teraz');
    type('Notatka', 'Pilny przegląd');
    save();
    expect(choices()).toEqual(FIVE);
    expect(savedCase('Auto')).toEqual(make('Auto'));

    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    postpone('A');
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(isEditing()).toBe(false);
    expect(titlesIn('now')).toEqual(['B', 'C', 'D', 'E', 'Auto']);
    expect(titlesIn('todo')).toEqual(['A']);
    expect(savedCase('Auto')?.note).toBe('Pilny przegląd');
  });

  test('zmiana miejsca chowa pytanie, a tekst zostaje', () => {
    saveCases([...five(), make('Auto')]);
    render(<App />);
    addToNow('Szósta');
    expect(choices()).toEqual(FIVE);
    fireEvent.click(screen.getByRole('radio', { name: 'Długoterminowe' }));
    expect(screen.queryByRole('group', { name: QUESTION })).toBeNull();
    expect(screen.getByLabelText<HTMLInputElement>('Co trzeba zrobić?').value).toBe('Szósta');

    click('Edytuj: Auto');
    pick('Teraz');
    save();
    expect(choices()).toEqual(FIVE);
    pick('Długoterminowe');
    expect(screen.queryByRole('group', { name: QUESTION })).toBeNull();
    save();
    expect(titlesIn('longterm')).toEqual(['Auto']);
  });

  test('edycja sprawy, która już jest w „Teraz”, nie pyta', () => {
    saveCases([...five(), make('F', { stage: 'now' })]);
    render(<App />);
    click('Edytuj: A');
    type('Notatka', 'x');
    save();
    expect(isEditing()).toBe(false);
    expect(savedCase('A')?.note).toBe('x');
  });

  test('wybrana sprawa zniknęła w drugiej karcie: pytanie wraca z aktualną listą', () => {
    saveCases(five());
    render(<App />);
    addToNow('Szósta');
    const changed = [...five().slice(1), make('Nowa', { stage: 'now' })];
    saveCases(changed);
    postpone('A');
    expect(choices()).toEqual(['B', 'C', 'D', 'E', 'Nowa']);
    expect(saved()).toEqual(changed);
  });
});

const statusText = () => screen.getByRole('status').textContent;
const closedTitles = () => {
  const summary = screen.queryByText(/^Zamknięte \(/);
  const group = summary?.closest('details');
  if (!summary || !group) return null;
  group.open = true;
  return [summary.textContent, ...within(group).getAllByRole('listitem').map((item) => item.textContent)];
};
const CLOSED_AT = '2026-12-20T10:00:00.000Z';

describe('zamykanie i przywracanie', () => {
  test('zamknięta sprawa znika z listy, a „Cofnij” ją przywraca', () => {
    saveCases([make('Raport', { stage: 'now' }), make('Auto')]);
    render(<App />);
    expect(closedTitles()).toBeNull();
    click('Zamknij: Raport');
    expect(statusText()).toBe('Zamknięto „Raport”.');
    expect(titlesIn('now')).toEqual([]);
    expect(closedTitles()).toEqual(['Zamknięte (1)', 'RaportPrzywróć']);
    expect(savedCase('Raport')?.closedAt).toBe('2026-12-24T12:00:00.000Z');
    expect(document.activeElement?.textContent).toBe('Zamknięto „Raport”.Cofnij');

    click('Cofnij');
    expect(statusText()).toBe('Przywrócono „Raport” do „Teraz”.');
    expect(titlesIn('now')).toEqual(['Raport']);
    expect(closedTitles()).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cofnij' })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Edytuj: Raport' }));
  });

  test('„Przywróć” działa z sekcji „Zamknięte”, od ostatnio zamkniętej', () => {
    saveCases([
      make('Dawna', { closedAt: '2026-12-01T10:00:00.000Z' }),
      make('Świeża', { closedAt: CLOSED_AT, stage: 'longterm' }),
    ]);
    render(<App />);
    expect(closedTitles()).toEqual(['Zamknięte (2)', 'ŚwieżaPrzywróć', 'DawnaPrzywróć']);
    click('Przywróć: Świeża');
    expect(titlesIn('longterm')).toEqual(['Świeża']);
    expect(closedTitles()).toEqual(['Zamknięte (1)', 'DawnaPrzywróć']);
  });

  test('przy pełnym „Teraz” sprawa wraca do „Do załatwienia”, a komunikat to mówi', () => {
    saveCases([...five(), make('Bank', { stage: 'now', closedAt: CLOSED_AT })]);
    render(<App />);
    closedTitles();
    click('Przywróć: Bank');
    expect(titlesIn('todo')).toEqual(['Bank']);
    expect(titlesIn('now')).toEqual(FIVE);
    expect(statusText()).toBe('„Teraz” jest pełne, więc „Bank” jest teraz w „Do załatwienia”.');
  });

  test('zamknięta ostatnia sprawa: „Nie masz otwartych spraw.”', () => {
    saveCases([make('Raport')]);
    render(<App />);
    expect(screen.queryByText('Nie masz otwartych spraw.')).toBeNull();
    click('Zamknij: Raport');
    expect(screen.getByText('Nie masz otwartych spraw.')).toBeDefined();
    expect(screen.queryByRole('region', { name: /^Sprawy/ })).toBeNull();
    expect(screen.queryByText('Nie masz jeszcze żadnych spraw.')).toBeNull();
  });

  test('nieudany zapis: komunikat, sprawa zostaje, a udana zmiana usuwa komunikat', () => {
    saveCases([make('Raport')]);
    render(<App />);
    const setItem = breakStorage();
    click('Zamknij: Raport');
    expect(alertText()).toBe('Nie udało się zapisać zmiany. Sprawa zostaje tam, gdzie była.');
    expect(titlesIn('todo')).toEqual(['Raport']);

    setItem.mockRestore();
    click('Edytuj: Raport');
    type('Notatka', 'x');
    save();
    expect(alertText()).toBeUndefined();
  });
});

describe('dwie karty', () => {
  const other = make('Z drugiej karty');

  test('edycja, zamknięcie i przywrócenie nie kasują sprawy z drugiej karty', () => {
    const titles = () => saved().map((item) => item.title);
    saveCases([make('Raport')]);
    render(<App />);
    click('Edytuj: Raport');
    type('Notatka', 'x');
    saveCases([make('Raport'), other]);
    save();
    expect(titles()).toEqual(['Raport', other.title]);

    saveCases([make('Raport'), other, make('Trzecia')]);
    click('Zamknij: Raport');
    expect(titles()).toEqual(['Raport', other.title, 'Trzecia']);

    saveCases([...saved(), make('Czwarta')]);
    click('Cofnij');
    expect(titles()).toEqual(['Raport', other.title, 'Trzecia', 'Czwarta']);
  });

  test('zmiany różnych pól w dwóch kartach zostają obie', () => {
    saveCases([make('Raport')]);
    render(<App />);
    click('Edytuj: Raport');
    type('Notatka', 'moja');
    saveCases([make('Raport', { dueOn: '2027-01-15' })]);
    save();
    expect(savedCase('Raport')).toMatchObject({ note: 'moja', dueOn: '2027-01-15' });
  });

  test('edytowaną sprawę zamknięto w drugiej karcie: okno i tekst zostają', () => {
    saveCases([make('Raport')]);
    render(<App />);
    click('Edytuj: Raport');
    type('Notatka', 'długi tekst');
    const closed = [make('Raport', { closedAt: CLOSED_AT })];
    saveCases(closed);
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY }));
    });
    expect(input('Notatka').value).toBe('długi tekst');
    save();
    expect(alertText()).toBe(
      'Tej sprawy nie ma już wśród otwartych. Zmiany są nadal w tym oknie, więc możesz je skopiować.',
    );
    expect(input('Notatka').value).toBe('długi tekst');
    expect(saved()).toEqual(closed);
    click('Anuluj');
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  test('zamknięcie i przywrócenie sprawy, którą druga karta już zmieniła', () => {
    const TEXT = 'Ta sprawa zmieniła się w innej karcie. Lista jest już aktualna.';
    saveCases([make('Raport'), make('Auto')]);
    render(<App />);
    saveCases([make('Auto')]);
    click('Zamknij: Raport');
    expect(alertText()).toBe(TEXT);
    expect(titlesIn('todo')).toEqual(['Auto']);

    click('Zamknij: Auto');
    saveCases([make('Auto')]);
    click('Cofnij');
    expect(alertText()).toBe(TEXT);
    expect(saved()).toEqual([make('Auto')]);
  });

  test('zapis uszkodzony w trakcie edycji: tekst zostaje, a treść jest nietknięta', () => {
    saveCases([make('Raport')]);
    render(<App />);
    click('Edytuj: Raport');
    type('Notatka', 'długi tekst');
    localStorage.setItem(STORAGE_KEY, '{');
    save();
    expect(dialog().getByRole('alert').textContent).toBe(
      'Nie udało się odczytać spraw, więc nic nie zapisano. Skopiuj zmiany i zamknij to okno, żeby zobaczyć przyczynę.',
    );
    expect(input('Notatka').value).toBe('długi tekst');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{');
  });

  test('zapis uszkodzony przed zamknięciem sprawy: jeden komunikat o przyczynie', () => {
    saveCases([make('Raport')]);
    render(<App />);
    localStorage.setItem(STORAGE_KEY, '{');
    click('Zamknij: Raport');
    expect(alertText()).toMatch(/^Nie udało się odczytać spraw, bo zapisane dane są uszkodzone/);
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{');
  });
});
