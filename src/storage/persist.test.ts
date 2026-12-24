import { afterEach, expect, test, vi } from 'vitest';
import { isPersisted, requestPersistence } from './persist.ts';

afterEach(() => vi.unstubAllGlobals());

function stub(storage: object | undefined) {
  vi.stubGlobal('navigator', { storage });
}

test.each([true, false])('odpowiedź przeglądarki: %s', async (answer) => {
  stub({ persisted: () => Promise.resolve(answer), persist: () => Promise.resolve(answer) });
  expect(await isPersisted()).toBe(answer);
  expect(await requestPersistence()).toBe(answer);
});

test('brak API i błąd znaczą, że zapis nie jest trwały', async () => {
  stub(undefined);
  expect(await isPersisted()).toBe(false);
  expect(await requestPersistence()).toBe(false);
  const fail = () => Promise.reject(new TypeError('Odmowa'));
  stub({ persisted: fail, persist: fail });
  expect(await isPersisted()).toBe(false);
  expect(await requestPersistence()).toBe(false);
});
