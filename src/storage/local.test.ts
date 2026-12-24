import { afterEach, describe, expect, test, vi } from 'vitest';
import type { Case } from '../domain/case.ts';
import {
  BACKUP_KEY,
  loadCases,
  loadLastBackup,
  readRaw,
  replaceCases,
  saveCases,
  saveLastBackup,
  STORAGE_KEY,
  subscribeCases,
  undoReplace,
} from './local.ts';

const ITEM: Case = {
  id: 'a',
  title: 'Umówić przegląd auta',
  note: '',
  stage: 'todo',
  urgent: false,
  dueOn: null,
  reviewOn: '2026-12-31',
  createdAt: '2026-12-24T10:00:00.000Z',
  closedAt: null,
};
const OTHER: Case = { ...ITEM, id: 'b', title: 'Nowa sprawa' };

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

test('pierwsze uruchomienie: brak danych to pusta lista', () => {
  expect(loadCases()).toEqual({ ok: true, cases: [] });
});

test('zapisane sprawy wracają, a kolejny zapis je zastępuje', () => {
  expect(saveCases([ITEM])).toEqual({ ok: true });
  expect(loadCases()).toEqual({ ok: true, cases: [ITEM] });
  expect(saveCases([ITEM, OTHER])).toEqual({ ok: true });
  expect(loadCases()).toEqual({ ok: true, cases: [ITEM, OTHER] });
});

describe('dane, których aplikacja nie rozumie', () => {
  test.each([
    ['corrupt', '{"schemaVersion":1,"cases":[{"title":"urwa'],
    ['corrupt', ''],
    ['newer-version', '{"schemaVersion":2,"cases":[]}'],
  ])('%s: odczyt oddaje surową treść, zapis jej nie rusza (%j)', (reason, raw) => {
    localStorage.setItem(STORAGE_KEY, raw);
    expect(loadCases()).toEqual({ ok: false, reason, raw });
    expect(saveCases([ITEM])).toEqual({ ok: false, reason: 'protected' });
    expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
  });
});

test.each([
  ['pusty tytuł', [{ ...OTHER, title: ' ' }]],
  ['powtórzone id', [ITEM, ITEM]],
])('nie zapisuje spraw, których potem nie odczyta: %s', (_name, cases) => {
  saveCases([ITEM]);
  expect(saveCases(cases)).toEqual({ ok: false, reason: 'invalid' });
  expect(loadCases()).toEqual({ ok: true, cases: [ITEM] });
});

describe('awarie przeglądarki', () => {
  test('brak miejsca: zapis zgłasza błąd, poprzednie dane zostają', () => {
    saveCases([ITEM]);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Brak miejsca', 'QuotaExceededError');
    });
    expect(saveCases([ITEM, OTHER])).toEqual({ ok: false, reason: 'write-failed' });
    expect(loadCases()).toEqual({ ok: true, cases: [ITEM] });
  });
  test('zablokowany dostęp: zwraca powód zamiast rzucać wyjątek', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Zablokowane', 'SecurityError');
    });
    expect(loadCases()).toEqual({ ok: false, reason: 'unavailable' });
    expect(saveCases([ITEM])).toEqual({ ok: false, reason: 'write-failed' });
  });
});

describe('zmiany z innej karty', () => {
  const notify = (key: string | null) => window.dispatchEvent(new StorageEvent('storage', { key }));

  test('zmiana spraw i wyczyszczenie danych wołają onChange, obcy klucz nie', () => {
    const onChange = vi.fn();
    const stop = subscribeCases(onChange);
    notify('inny-klucz');
    expect(onChange).toHaveBeenCalledTimes(0);
    notify(STORAGE_KEY);
    expect(onChange).toHaveBeenCalledTimes(1);
    notify(null);
    expect(onChange).toHaveBeenCalledTimes(2);
    notify(BACKUP_KEY);
    expect(onChange).toHaveBeenCalledTimes(3);
    stop();
  });
  test('po zakończeniu nasłuchu nic nie woła', () => {
    const onChange = vi.fn();
    subscribeCases(onChange)();
    notify(STORAGE_KEY);
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('zastąpienie kopią i cofnięcie', () => {
  test.each([
    ['poprawne dane', '{"schemaVersion":1,"cases":[]}'],
    ['uszkodzone dane', '{"schemaVersion":1,"cases":[{"title":"urwa'],
    ['pusty tekst', ''],
    ['nowsza wersja', '{"schemaVersion":2,"cases":[]}'],
    ['brak danych', null],
  ])('%s: kopia je zastępuje, a cofnięcie przywraca co do znaku', (_name, before) => {
    if (before !== null) localStorage.setItem(STORAGE_KEY, before);
    expect(readRaw()).toEqual({ ok: true, text: before });

    const result = replaceCases([ITEM, OTHER], before);
    expect(loadCases()).toEqual({ ok: true, cases: [ITEM, OTHER] });
    if (!result.ok) throw new Error(result.reason);
    expect(result.previous).toBe(before);

    expect(undoReplace(result.previous, result.written).ok).toBe(true);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(before);
  });

  test('inna karta zmieniła dane: ani zastąpienie, ani cofnięcie ich nie rusza', () => {
    saveCases([ITEM]);
    const seen = localStorage.getItem(STORAGE_KEY);
    saveCases([ITEM, OTHER]);
    expect(replaceCases([], seen)).toEqual({ ok: false, reason: 'changed' });
    expect(replaceCases([], null)).toEqual({ ok: false, reason: 'changed' });
    expect(undoReplace(null, seen)).toEqual({ ok: false, reason: 'changed' });
    expect(loadCases()).toEqual({ ok: true, cases: [ITEM, OTHER] });
  });

  test('nie zapisuje kopii, której potem nie odczyta', () => {
    localStorage.setItem(STORAGE_KEY, '{');
    expect(replaceCases([ITEM, ITEM], '{')).toEqual({ ok: false, reason: 'invalid' });
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{');
  });

  test('brak miejsca: poprzednie dane zostają', () => {
    localStorage.setItem(STORAGE_KEY, '{');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Brak miejsca', 'QuotaExceededError');
    });
    expect(replaceCases([ITEM], '{')).toEqual({ ok: false, reason: 'write-failed' });
    expect(undoReplace('[]', '{')).toEqual({ ok: false, reason: 'write-failed' });
    expect(localStorage.getItem(STORAGE_KEY)).toBe('{');
  });
});

describe('data ostatniej kopii', () => {
  test('zapisana wraca, a null ją usuwa', () => {
    expect(loadLastBackup()).toBeNull();
    saveLastBackup('2026-12-24T10:00:00.000Z');
    expect(loadLastBackup()).toBe('2026-12-24T10:00:00.000Z');
    saveLastBackup(null);
    expect(loadLastBackup()).toBeNull();
  });
  test.each(['', 'wczoraj', '2026-12-24'])('zła wartość to brak daty: %j', (value) => {
    localStorage.setItem(BACKUP_KEY, value);
    expect(loadLastBackup()).toBeNull();
  });
});

test('zablokowany dostęp: żadna funkcja kopii nie rzuca wyjątku', () => {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Zablokowane', 'SecurityError');
  });
  expect(readRaw()).toEqual({ ok: false });
  expect(replaceCases([ITEM], null)).toEqual({ ok: false, reason: 'write-failed' });
  expect(undoReplace(null, null)).toEqual({ ok: false, reason: 'write-failed' });
  expect(loadLastBackup()).toBeNull();
  expect(() => saveLastBackup('2026-12-24T10:00:00.000Z')).not.toThrow();
  vi.restoreAllMocks();
});
