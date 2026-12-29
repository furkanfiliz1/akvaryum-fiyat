"use strict";

const cachePrefix = "akvaryum-fiyat-";
const cacheName = cachePrefix + "v1";
const files = ["./", "./index.html", "./app.js", "./app.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(files)));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(cachePrefix) && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(fetch(request).catch(() => caches.open(cacheName).then(cache =>
    cache.match(request).then(response => response || (request.mode === "navigate"
      ? cache.match("./index.html")
      : Response.error())))));
});
