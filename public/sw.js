// Coquille hors ligne des écrans professionnels. Aucune réponse d'API n'est mise en cache ici.
const C = 'damoui-pro-v1', PAGES = ['/admin', '/salle', '/cuisine']
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())))
self.addEventListener('message', e => { if (e.data === 'logout') e.waitUntil(caches.delete(C)) })
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin) return
  if (u.pathname.startsWith('/_next/static/') || u.pathname.startsWith('/icons/')) {
    e.respondWith(caches.open(C).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r })))
  } else if (e.request.mode === 'navigate' && PAGES.includes(u.pathname)) {
    e.respondWith(fetch(e.request).then(async r => { if (r.ok && !r.redirected) (await caches.open(C)).put(u.pathname, r.clone()); return r }).catch(async () => (await caches.match(u.pathname)) || Response.error()))
  }
})
