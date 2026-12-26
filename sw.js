// Apre l'app anche senza rete. A ogni nuova versione cambia il numero qui e in VERSIONE dentro app.js.
// I file di una versione si scaricano tutti insieme e si usano solo insieme: mai metà vecchi e metà nuovi.
const N = 10, V = 'libreria-' + N, FILES = ['./', 'index.html', 'app.css', 'app.js', 'fonti.js', 'dati.js', 'cartolina.js', 'font.woff2', 'manifest.webmanifest', 'icona-180.png', 'icona-192.png', 'icona-512.png'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const r = await Promise.all(FILES.map(f => fetch(f + '?v=' + N, { cache: 'reload' })));
  if (r.some(x => !x.ok)) throw new Error('File mancanti');
  const c = await caches.open(V);
  await Promise.all(FILES.map((f, i) => c.put(f, r[i])));
  await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('libreria-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === location.origin) {
    if (u.searchParams.has('ripara')) return;
    e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
  } else if (e.request.destination === 'image') {
    e.respondWith(caches.open('copertine').then(c => c.match(e.request.url)).then(r => r || fetch(e.request)));
  }
});
