/* Service worker de "La Banda": avvio veloce e funzionamento offline della "scocca".
   Quando cambi i file sul sito, aumenta VERSIONE di 1 così i telefoni si aggiornano. */
var VERSIONE = 'banda-v5';
var SHELL = ['./', './index.html', './fb.js', './config.js', './manifest.json',
  './icon-192.png', './icon-512.png', './apple-touch-icon.png', './icon-maskable-512.png', './apertura.mp3'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSIONE).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSIONE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  // Mai mettere in cache il database o l'accesso: sempre dalla rete.
  if (/googleapis\.com|firebaseio|identitytoolkit|securetoken/.test(url.hostname)) return;

  var stessoSito = url.origin === self.location.origin;
  var statico = /gstatic\.com|fonts\.googleapis\.com/.test(url.hostname);
  if (!stessoSito && !statico) return;

  if (statico) {
    // Librerie Firebase e font: dalla cache, se no dalla rete.
    e.respondWith(caches.match(req).then(function (r) {
      return r || fetch(req).then(function (res) {
        var copia = res.clone();
        caches.open(VERSIONE).then(function (c) { c.put(req, copia); });
        return res;
      });
    }));
    return;
  }

  // File dell'app: prima la rete (così le modifiche arrivano subito), ma se la rete
  // tarda più di 2,5 secondi o manca si usa la copia salvata: avvio sempre veloce.
  e.respondWith(new Promise(function (resolve) {
    var fatto = false;
    function da(r) { if (!fatto && r) { fatto = true; resolve(r); } }
    var cache = caches.match(req, { ignoreSearch: true });
    var timer = setTimeout(function () { cache.then(da); }, 2500);
    fetch(req).then(function (res) {
      clearTimeout(timer);
      if (res && res.status === 200) { var copia = res.clone(); caches.open(VERSIONE).then(function (c) { c.put(req, copia); }); }
      da(res);
    }).catch(function () { clearTimeout(timer); cache.then(function (r) { da(r || Response.error()); }); });
  }));
});
