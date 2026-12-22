/* sw.js – service worker: zapamiętuje pliki aplikacji, żeby lista działała w sklepie bez zasięgu.
   Przy każdej zmianie plików podbij WERSJA (test-spojnosci.js pilnuje, żeby
   WERSJA = WERSJA_APLIKACJI z js/app.js, a PLIKI zawierały każdy skrypt i styl z index.html). */
const WERSJA = 'dieta-v2';
const PLIKI = ['./', 'index.html', 'styl.css', 'manifest.webmanifest', 'ikona.svg',
  'js/dane.js', 'js/generator.js', 'js/magazyn.js', 'js/app.js'];
const ADRESY = new Set(PLIKI.map(p => new URL(p, self.location).href));
const START = new URL('./', self.location).href;

self.addEventListener('install', e => e.waitUntil(caches.open(WERSJA).then(c => c.addAll(PLIKI))));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(k => Promise.all(k.filter(n => n !== WERSJA).map(n => caches.delete(n))))));
// Najpierw sieć (świeża wersja), bez sieci – kopia z pamięci.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  const url = new URL(e.request.url);
  const nawigacja = e.request.mode === 'navigate';
  const klucz = nawigacja ? START : url.origin + url.pathname;
  const zapamietac = nawigacja || (!url.search && ADRESY.has(klucz));
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => {
    if (zapamietac && r.ok) { const kopia = r.clone(); caches.open(WERSJA).then(c => c.put(klucz, kopia)); }
    return r;
  }).catch(() => caches.match(klucz).then(r => r || Response.error())));
});
