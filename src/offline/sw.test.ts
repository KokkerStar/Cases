import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import source from '../../public/sw.js?raw';

const ORIGIN = 'https://kokkerstar.github.io';
const SCOPE = `${ORIGIN}/Cases/`;
const CACHE = 'cases-offline-v1';
const EXTRAS = ['manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

type Target = string | { url: string };
type Handler = (event: object) => void;
type Reply = { status?: number; redirected?: boolean; delay?: number; body: string };

const urlOf = (target: Target) => (typeof target === 'string' ? target : target.url);
const page = (version: string) =>
  `<title>${version}</title><script type="module" crossorigin src="./assets/${version}.js"></script>` +
  `<link rel="stylesheet" crossorigin href="./assets/${version}.css">`;

/** Pamięć plików wspólna dla całego adresu, tak jak w przeglądarce. */
let stores: Map<string, Map<string, string>>;
/** Pliki na serwerze. Brak wpisu = 404. */
let server: Map<string, Reply>;
let network: 'ok' | 'offline' | 'silent';
let handlers: Map<string, Handler>;

function publish(version: string) {
  for (const url of server.keys()) if (url.includes('/assets/')) server.delete(url);
  server.set(SCOPE, { body: page(version) });
  server.set(`${SCOPE}assets/${version}.js`, { body: `js ${version}` });
  server.set(`${SCOPE}assets/${version}.css`, { body: `css ${version}` });
}

function openCache(name: string) {
  const store = stores.get(name) ?? new Map<string, string>();
  stores.set(name, store);
  return {
    match: async (target: Target) => {
      const body = store.get(urlOf(target));
      return body === undefined ? undefined : new Response(body);
    },
    put: async (target: Target, response: Response) => {
      store.set(urlOf(target), await response.text());
    },
    keys: async () => [...store.keys()].map((url) => ({ url })),
    delete: async (target: Target) => store.delete(urlOf(target)),
  };
}

async function fakeFetch(target: Target): Promise<Response> {
  if (network === 'offline') throw new TypeError('Failed to fetch');
  if (network === 'silent') return new Promise(() => {});
  const reply = server.get(urlOf(target)) ?? { status: 404, body: '404' };
  if (reply.delay) await new Promise((resolve) => setTimeout(resolve, reply.delay));
  const response = new Response(reply.body, { status: reply.status ?? 200 });
  Object.defineProperty(response, 'redirected', { value: reply.redirected ?? false });
  return response;
}

async function lifecycle(type: 'install' | 'activate') {
  const work: Promise<unknown>[] = [];
  handlers.get(type)?.({ waitUntil: (promise: Promise<unknown>) => work.push(promise) });
  await Promise.all(work);
}

/** null = service worker nie zajął się żądaniem. done kończy się razem z pracą w tle. */
function request(url: string, method = 'GET') {
  const answers: Promise<Response>[] = [];
  const work: Promise<unknown>[] = [];
  handlers.get('fetch')?.({
    request: { url, method },
    respondWith: (answer: Promise<Response>) => answers.push(answer),
    waitUntil: (promise: Promise<unknown>) => work.push(promise),
  });
  return { answer: answers[0] ?? null, done: Promise.all(work) };
}

async function open(url: string): Promise<string> {
  const { answer, done } = request(url);
  if (answer === null) throw new Error(`Nieobsłużone: ${url}`);
  const text = await (await answer).text();
  await done;
  return text;
}

const saved = () => [...(stores.get(CACHE)?.keys() ?? [])].map((url) => url.replace(SCOPE, './')).sort();
const files = (...versions: string[]) =>
  ['./', ...EXTRAS.map((name) => `./${name}`), ...versions.flatMap((v) => [`./assets/${v}.js`, `./assets/${v}.css`])].sort();

beforeEach(() => {
  stores = new Map();
  server = new Map(EXTRAS.map((name) => [SCOPE + name, { body: name }]));
  network = 'ok';
  handlers = new Map();
  publish('v1');
  const self = {
    addEventListener: (type: string, handler: Handler) => handlers.set(type, handler),
    registration: { scope: SCOPE },
    location: new URL(`${SCOPE}sw.js`),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  const caches = {
    open: async (name: string) => openCache(name),
    keys: async () => [...stores.keys()],
    delete: async (name: string) => stores.delete(name),
  };
  new Function('self', 'caches', 'fetch', source)(self, caches, fakeFetch);
});
afterEach(() => vi.useRealTimers());

describe('instalacja', () => {
  test('zapisuje stronę, jej pliki, manifest i ikony', async () => {
    await lifecycle('install');
    expect(saved()).toEqual(files('v1'));
  });

  test.each(['assets/v1.css', 'icon-192.png'])('brak pliku %s ją przerywa', async (name) => {
    server.delete(SCOPE + name);
    await expect(lifecycle('install')).rejects.toThrow();
    expect(saved()).not.toContain('./');
  });

  test('strona bez plików z ./assets/ ją przerywa', async () => {
    server.set(SCOPE, { body: '<title>Zaloguj się do sieci</title>' });
    await expect(lifecycle('install')).rejects.toThrow();
    expect(saved()).toEqual([]);
  });

  test('aktywacja sprząta tylko stare pliki Cases', async () => {
    for (const name of ['cases-offline-v0', CACHE, 'menu-v1', 'cases-inne']) openCache(name);
    await lifecycle('activate');
    expect([...stores.keys()]).toEqual([CACHE, 'menu-v1', 'cases-inne']);
  });
});

describe('otwarcie strony', () => {
  beforeEach(() => lifecycle('install'));

  test.each(['', 'index.html', '?z=ikony'])('z internetem jest najnowsza wersja: „%s”', async (path) => {
    publish('v2');
    expect(await open(SCOPE + path)).toBe(page('v2'));
  });

  test('bez internetu jest zapisana strona i jej pliki', async () => {
    network = 'offline';
    expect(await open(SCOPE)).toBe(page('v1'));
    expect(await open(`${SCOPE}?z=ikony`)).toBe(page('v1'));
    expect(await open(`${SCOPE}assets/v1.js`)).toBe('js v1');
    expect(await open(`${SCOPE}icon.svg`)).toBe('icon.svg');
  });

  test('zmieniona ikona zapisuje się przy pobraniu', async () => {
    server.set(`${SCOPE}icon.svg`, { body: 'nowa ikona' });
    await open(`${SCOPE}icon.svg`);
    network = 'offline';
    expect(await open(`${SCOPE}icon.svg`)).toBe('nowa ikona');
  });

  test.each<[string, Reply]>([
    ['404', { status: 404, body: '404' }],
    ['przekierowanie', { redirected: true, body: page('v2') }],
    ['obca strona', { body: '<title>Zaloguj się do sieci</title>' }],
  ])('%s: zostaje zapisana strona', async (_name, reply) => {
    server.set(SCOPE, reply);
    expect(await open(SCOPE)).toBe(page('v1'));
    network = 'offline';
    expect(await open(SCOPE)).toBe(page('v1'));
  });

  test('sieć milczy: zapisana strona po 3 sekundach, nie wcześniej', async () => {
    vi.useFakeTimers();
    network = 'silent';
    let text = '';
    void request(SCOPE).answer?.then(async (response) => {
      text = await response.text();
    });
    await vi.advanceTimersByTimeAsync(2999);
    expect(text).toBe('');
    await vi.advanceTimersByTimeAsync(1);
    expect(text).toBe(page('v1'));
  });
});

test('bez zapisanej strony oddaje to, co przyszło z sieci', async () => {
  server.set(SCOPE, { status: 404, body: 'Nie ma takiej strony' });
  expect(await open(SCOPE)).toBe('Nie ma takiej strony');
  network = 'offline';
  await expect(request(SCOPE).answer).rejects.toThrow('Failed to fetch');
});

describe('nowa wersja', () => {
  beforeEach(() => lifecycle('install'));

  test('po otwarciu z internetem działa potem bez internetu', async () => {
    publish('v2');
    await open(SCOPE);
    network = 'offline';
    expect(await open(SCOPE)).toBe(page('v2'));
    expect(await open(`${SCOPE}assets/v2.css`)).toBe('css v2');
  });

  test('zostają pliki poprzedniej wersji, także po ponownym otwarciu, a starszych nie ma', async () => {
    publish('v2');
    await open(SCOPE);
    await open(SCOPE);
    expect(saved()).toEqual(files('v1', 'v2'));
    publish('v3');
    await open(SCOPE);
    expect(saved()).toEqual(files('v2', 'v3'));
  });

  test('niepełna wersja nie zastępuje poprzedniej', async () => {
    publish('v2');
    server.delete(`${SCOPE}assets/v2.css`);
    await open(SCOPE);
    network = 'offline';
    expect(await open(SCOPE)).toBe(page('v1'));
    expect(await open(`${SCOPE}assets/v1.css`)).toBe('css v1');
  });

  test('strona, która przyszła po 3 sekundach, jest przy następnym otwarciu', async () => {
    vi.useFakeTimers();
    publish('v2');
    server.set(SCOPE, { body: page('v2'), delay: 5000 });
    const { answer, done } = request(SCOPE);
    await vi.advanceTimersByTimeAsync(3000);
    expect(await (await answer)?.text()).toBe(page('v1'));
    await vi.advanceTimersByTimeAsync(2000);
    await done;
    network = 'offline';
    expect(await open(SCOPE)).toBe(page('v2'));
  });
});

test.each([
  ['POST', SCOPE],
  ['GET', `${ORIGIN}/Menu/`],
  ['GET', 'https://example.com/Cases/'],
  ['GET', `${SCOPE}sw.js`],
])('nie zajmuje się żądaniem %s %s', async (method, url) => {
  await lifecycle('install');
  expect(request(url, method).answer).toBeNull();
});
