/**
 * Service worker «Словаря Урала».
 * Держит офлайн-оболочку (главная, поиск, карта, тренажёр), кэширует
 * неизменяемую статику Next.js и данные поиска. Аудио, видео и задания
 * не кэшируются — они тяжёлые и открываются по сети.
 */
const VERSION = 'slovar-urala-v1';
const PRECACHE = [
  '/',
  '/poisk/',
  '/karta/',
  '/trenazher/',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/data/search/meta.json',
  '/data/map-points.json',
  '/data/ural-regions.json',
  '/data/trainer.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      await Promise.all(
        PRECACHE.map(async (url) => {
          try {
            await cache.add(new Request(url, { cache: 'reload' }));
          } catch {
            /* один недоступный файл не должен ломать установку */
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

const CACHEABLE_PREFIXES = ['/_next/static/', '/data/', '/icons/'];

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (/^\/(audio|video|exercises)\//.test(url.pathname)) return;

  // Страницы: сеть, при обрыве — кэш и поиск как запасной вход.
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          if (response.ok) {
            const cache = await caches.open(VERSION);
            cache.put(request, response.clone()).catch(() => {});
          }
          return response;
        } catch {
          const cache = await caches.open(VERSION);
          return (
            (await cache.match(request)) ||
            (await cache.match('/poisk/')) ||
            (await cache.match('/')) ||
            Response.error()
          );
        }
      })(),
    );
    return;
  }

  if (!CACHEABLE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return;

  // Статика и данные: сначала кэш, параллельно обновляем из сети.
  event.respondWith(
    (async () => {
      const cache = await caches.open(VERSION);
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((response) => {
          if (response.ok) cache.put(request, response.clone()).catch(() => {});
          return response;
        })
        .catch(() => null);
      return cached || (await network) || Response.error();
    })(),
  );
});
