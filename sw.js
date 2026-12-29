const prefix = 'akvaryum-fiyat-';
const version = prefix + "/akvaryum-fiyat/_expo/static/js/web/index-bd52046a801a41d7e063dce2103dc900.js";
const assets = ["./","./index.html","./app.webmanifest","./icon-192.png","./icon-512.png","./favicon.ico","/akvaryum-fiyat/_expo/static/js/web/index-bd52046a801a41d7e063dce2103dc900.js"];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(assets)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith(prefix) && key !== version)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(version);
    return await cache.match(request) || (request.mode === 'navigate' ? await cache.match('./index.html') : undefined) || Response.error();
  }));
});