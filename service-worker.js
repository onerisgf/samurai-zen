const cacheName = 'samurai-zen-menu-v1:' + self.registration.scope;
const home = new URL('./', self.registration.scope).href;
const shell = ['index.html', 'install.js', 'manifest.webmanifest',
  'icons/samurai-192.png', 'icons/samurai-512.png'].map(path => new URL(path, home).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll([home, ...shell])));
});

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  url.search = '';
  if (request.method !== 'GET' || (url.href !== home && !shell.includes(url.href))) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(url.href) ?? Response.error();
  }));
});
