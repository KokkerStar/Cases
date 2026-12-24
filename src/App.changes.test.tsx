import { fireEvent, render, screen, within } from '@testing-library/react';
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
  test('pilność, termin i notatka są przy sprawie, a bez nich jest sama treść', () => {
    saveCases([make('Raport', { urgent: true, dueOn: '2027-01-15', note: 'Dla szefa' }), make('Auto')]);
    render(<App />);
    const [first, second] = screen.getAllByRole('listitem');
    expect(first?.textContent).toBe('RaportPilne · Termin: 15.01.2027 · Dla szefaEdytujZamknij');
    expect(second?.textContent).toBe('AutoEdytujZamknij');
  });
});

describe('edycja', () => {
  test('zmiana wszystkich pól jest na liście i w zapisie', () => {
    saveCases([make('Raport')]);
    render(<App />);
    click('Edytuj: Raport');
    expect(input('Treść').value).toBe('Raport');
    expect(input('Do załatwienia').checked).toBe(true);
    type('Treść', ' Raport roczny ');
    pick('Długoterminowe');
    pick('Pilne');
    type('Termin', '2027-01-15');
    type('Notatka', 'Dwie\nlinie');
    save();
    expect(isEditing()).toBe(false);
    expect(titlesUnder('Długoterminowe (1)')).toEqual(['Raport roczny']);
    expect(saved()).toEqual([
      make('Raport', {
        title: 'Raport roczny',
        stage: 'longterm',
        urgent: true,
        dueOn: '2027-01-15',
        note: 'Dwie\nlinie',
        reviewOn: '2027-01-23',
      }),
    ]);
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Edytuj: Raport roczny' }));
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
