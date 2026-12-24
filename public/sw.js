// Praca offline. Zasady są w docs/tasks/T07-publikacja-i-offline.md.
// Nie zmieniaj nazwy ani miejsca tego pliku: tylko pod tym adresem przeglądarki szukają jego nowej wersji.

// Pamięć plików jest wspólna dla wszystkich stron kokkerstar.github.io, więc sprzątamy tylko swoją.
const CACHE_PREFIX = 'cases-offline-';
const CACHE_NAME = 'cases-offline-v1';
const NETWORK_TIMEOUT_MS = 3000;

const SCOPE = self.registration.scope;
const ASSETS = new URL('./assets/', SCOPE).href;
const EXTRAS = [
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
].map((path) => new URL(path, SCOPE).href);

/** Adresy plików z ./assets/, których potrzebuje strona. Taki zapis tworzy Vite. */
function assetsOf(html) {
  return [...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((match) => new URL(match[1], SCOPE).href);
}

async function fetchFile(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

/** Treść strony z sieci. Rzuca, gdy to nie jest strona Cases, na przykład przy 404 lub przekierowaniu. */
async function fetchPage() {
  // Bez no-cache przeglądarka mogłaby przez 10 minut podawać poprzednią wersję.
  const response = await fetchFile(SCOPE, { cache: 'no-cache' });
  const html = await response.text();
  if (response.redirected || assetsOf(html).length === 0) throw new Error('To nie jest strona Cases');
  return html;
}

function pageResponse(html) {
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

function find(cache, url) {
  return cache.match(url, { ignoreVary: true });
}

/** Najpierw pliki, potem strona, na końcu sprzątanie. Przerwane w połowie zostawia działającą poprzednią wersję. */
async function savePage(html) {
  const cache = await caches.open(CACHE_NAME);
  const assets = assetsOf(html);
  const missing = [];
  for (const url of assets) {
    if (!(await find(cache, url))) missing.push(url);
  }
  const responses = await Promise.all(missing.map((url) => fetchFile(url)));
  await Promise.all(responses.map((response, index) => cache.put(missing[index], response)));

  const savedPage = await find(cache, SCOPE);
  const previous = savedPage ? await savedPage.text() : '';
  if (previous === html) return;
  await cache.put(SCOPE, pageResponse(html));

  // Poprzednia strona mogła właśnie zostać podana i dopiero pobiera swoje pliki.
  const keep = new Set([...assets, ...assetsOf(previous)]);
  for (const { url } of await cache.keys()) {
    if (url.startsWith(ASSETS) && !keep.has(url)) await cache.delete(url);
  }
}

let saving = Promise.resolve();

/** Zapisy idą po kolei, żeby jeden nie sprzątał plików drugiego. */
function queueSave(html) {
  saving = saving.then(() => savePage(html)).catch(() => undefined);
  return saving;
}

async function install() {
  const html = await fetchPage();
  const extras = await Promise.all(EXTRAS.map((url) => fetchFile(url, { cache: 'no-cache' })));
  await savePage(html);
  const cache = await caches.open(CACHE_NAME);
  await Promise.all(extras.map((response, index) => cache.put(EXTRAS[index], response)));
  await self.skipWaiting();
}

async function activate() {
  const names = await caches.keys();
  const old = names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME);
  await Promise.all(old.map((name) => caches.delete(name)));
  await self.clients.claim();
}

async function answerPage(request, page) {
  const cache = await caches.open(CACHE_NAME);
  const savedPage = await find(cache, SCOPE);
  // Bez zapisanej strony przeglądarka ma dostać prawdziwą odpowiedź serwera albo własny błąd sieci.
  if (!savedPage) return page.then(pageResponse, () => fetch(request));
  const timeout = new Promise((resolve) => setTimeout(resolve, NETWORK_TIMEOUT_MS, savedPage));
  return Promise.race([page.then(pageResponse, () => savedPage), timeout]);
}

async function answerAsset(request) {
  const cache = await caches.open(CACHE_NAME);
  return (await find(cache, request.url)) ?? fetch(request);
}

async function answerExtra(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetchFile(request.url, { cache: 'no-cache' });
    await cache.put(request.url, response.clone());
    return response;
  } catch {
    return (await find(cache, request.url)) ?? fetch(request);
  }
}

self.addEventListener('install', (event) => event.waitUntil(install()));
self.addEventListener('activate', (event) => event.waitUntil(activate()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = request.url.split(/[?#]/)[0];

  if (url === SCOPE || url === `${SCOPE}index.html`) {
    const page = fetchPage();
    event.respondWith(answerPage(request, page));
    event.waitUntil(page.then(queueSave, () => undefined));
  } else if (url.startsWith(ASSETS)) {
    event.respondWith(answerAsset(request));
  } else if (EXTRAS.includes(url)) {
    event.respondWith(answerExtra(request));
  }
});
