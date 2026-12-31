// =====================================================================
// sw.js v2 — офлайн-кэш ядра плеера (X3D)
// В старой версии был только fetch-перехват: кэш не наполнялся и не
// чистился, офлайн не работал. Теперь ядро кэшируется при установке.
// =====================================================================
var CACHE = 'x3d-shell-v2';
var CORE = [
  './', './index.html', './manifest.json', './icon.png',
  './studio_pro.js', './adapt_tv_cube.js', './v8_pro_plus.js',
  './relax_shake_eco.js', './core_fix_v9.js',
  './native_folder_persist.js', './meteor_seek_heart.js',
  './intro_fx.js', './logo3d_engine.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      // Отсутствующий файл не должен ломать установку — ловим тихо
      return Promise.all(CORE.map(function (u) {
        return c.add(u).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;

  e.respondWith(
    fetch(req).then(function (resp) {
      // Кэшируем успешные ответы ядра (js/html/иконки), но не аудио и не blob
      if (resp && resp.ok && req.destination !== 'audio') {
        caches.open(CACHE).then(function (c) { c.put(req, resp.clone()); });
      }
      return resp;
    }).catch(function () {
      if (req.mode === 'navigate') return caches.match('./index.html');
      return caches.match(req, { ignoreSearch: true }).then(function (hit) {
        return hit || Response.error();
      });
    })
  );
});
