// Apre l'app anche senza rete. Cambia il numero a ogni nuova versione dei file.
const V = 'libreria-9', FILES = ['./', 'index.html', 'app.css', 'app.js', 'fonti.js', 'dati.js', 'cartolina.js', 'font.woff2', 'manifest.webmanifest', 'icona-180.png', 'icona-192.png', 'icona-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('libreria-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === location.origin) {
    e.respondWith((async () => {
      const c = await caches.open(V), rete = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
      const lenta = new Promise(r => setTimeout(r, 2500)).then(() => c.match(e.request, { ignoreSearch: true }));
      return await Promise.race([rete, lenta]).catch(() => null) || await c.match(e.request, { ignoreSearch: true }) || rete;
    })());
  } else if (e.request.destination === 'image') {
    e.respondWith(caches.open('copertine').then(c => c.match(e.request.url)).then(r => r || fetch(e.request)));
  }
});
