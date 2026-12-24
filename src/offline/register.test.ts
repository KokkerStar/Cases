import { afterEach, expect, test, vi } from 'vitest';
import { registerOffline } from './register.ts';

afterEach(() => vi.unstubAllGlobals());

function stub(register: () => Promise<unknown>) {
  const spy = vi.fn(register);
  vi.stubGlobal('navigator', { serviceWorker: { register: spy } });
  return spy;
}

test('włącza sw.js z katalogu aplikacji i sprawdza go zawsze w sieci', async () => {
  const register = stub(() => Promise.resolve({}));
  await registerOffline(true);
  expect(register.mock.calls).toEqual([['./sw.js', { updateViaCache: 'none' }]]);
});

test('wyłączone przy npm run dev', async () => {
  const register = stub(() => Promise.resolve({}));
  await registerOffline(false);
  expect(register).not.toHaveBeenCalled();
});

test('brak API i odmowa przeglądarki nie przerywają startu', async () => {
  vi.stubGlobal('navigator', {});
  await expect(registerOffline(true)).resolves.toBeUndefined();
  stub(() => Promise.reject(new DOMException('Odmowa', 'SecurityError')));
  await expect(registerOffline(true)).resolves.toBeUndefined();
});
