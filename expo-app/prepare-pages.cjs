const fs = require('node:fs');

const page = 'dist/index.html';
const html = fs.readFileSync(page, 'utf8');
const bundle = html.match(/<script src="([^"]+)" defer>/)?.[1];
if (!bundle) throw new Error('Expo web bundle path is missing.');
fs.writeFileSync(page, html
  .replace('<html lang="en">', '<html lang="tr">')
  .replace('You need to enable JavaScript to run this app.', 'Uygulamayı açmak için JavaScript’i etkinleştir.')
  .replace('</head>', '<meta name="theme-color" content="#eeeeee"><link rel="manifest" href="./app.webmanifest"><link rel="apple-touch-icon" href="./icon-192.png"></head>')
  .replace('</body>', '<script>if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(console.warn)</script></body>'));

const assets = ['./', './index.html', './app.webmanifest', './icon-192.png', './icon-512.png', './favicon.ico', bundle];
const worker = `const prefix = 'akvaryum-fiyat-';
const version = prefix + ${JSON.stringify(bundle)};
const assets = ${JSON.stringify(assets)};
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
});`;
fs.writeFileSync('dist/sw.js', worker);
