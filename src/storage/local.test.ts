import { afterEach, describe, expect, test, vi } from 'vitest';
import type { Case } from '../domain/case.ts';
import { loadCases, saveCases, STORAGE_KEY, subscribeCases } from './local.ts';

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
    stop();
  });
  test('po zakończeniu nasłuchu nic nie woła', () => {
    const onChange = vi.fn();
    subscribeCases(onChange)();
    notify(STORAGE_KEY);
    expect(onChange).not.toHaveBeenCalled();
  });
});
