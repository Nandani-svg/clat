// Keeps the board's own files on the device so it opens without a connection.
// Account data (/api) and Vercel's analytics (/_vercel) are never touched; other sites (fonts) are left to the browser.
const CACHE = 'clat-7afac37ef2e3';
const CORE = ['/', '/app.js', '/manifest.webmanifest', '/icons/favicon.svg', '/icons/icon-192.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/') || url.pathname.startsWith('/_vercel/')) return;
  // Network first, so updates show straight away; fall back to the saved copy when offline.
  e.respondWith(fetch(req).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(url.pathname === '/index.html' ? '/' : req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('/') : Response.error()))));
});
