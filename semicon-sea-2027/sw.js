/*
  Service worker: lets the app open from the home screen and keep working
  on weak venue Wi-Fi. It always tries the internet first, so updates show
  up straight away, and only falls back to the saved copy when offline.
  Google Sheet requests are not touched here (js/data.js caches those).
*/
var CACHE = 'ssea27-v10';
var SHELL = [
  './',
  './index.html',
  './css/styles.css',
  './js/config.js',
  './js/i18n.js',
  './js/data.js',
  './js/map.js',
  './js/app.js',
  './js/survey-questions.js',
  './js/survey.js',
  './assets/banner.png',
  './assets/semi-logo-white.png',
  './assets/semicon-sea-logo-white.png',
  './assets/icon-192.png',
  './manifest.webmanifest'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;

  e.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || caches.match('./index.html');
      });
    })
  );
});
