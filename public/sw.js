// Network first for the page. Hashed assets and stamped models never change, so they are kept across releases: the game opens fast and survives a bad signal.
const V = 'sosmed-life-v68', KEEP = 'sosmed-life-files'
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => c.addAll(['./']))) })
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V && x !== KEEP).map(x => caches.delete(x)))).then(() => caches.open(KEEP)).then(async c => { const k = (await c.keys()).filter(x => /\/assets\//.test(x.url)); await Promise.all(k.slice(0, Math.max(0, k.length - 160)).map(x => c.delete(x))) }).then(() => clients.claim())))
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('/version.json') || /^\/(api|statistik|sponsor|feedback)(\/|$)/.test(u.pathname)) return
  const model = /\/(models|suara)\//.test(u.pathname) && u.searchParams.has('v'), put = name => r => { if (r.ok) { const c = r.clone(); caches.open(name).then(async x => { if (model) for (const k of await x.keys()) if (new URL(k.url).pathname === u.pathname && k.url !== e.request.url) await x.delete(k); await x.put(e.request, c) }).catch(() => { /* storage full: play on without keeping it */ }) } return r }
  e.respondWith(model || /\/assets\//.test(u.pathname) ? caches.match(e.request).then(h => h || fetch(e.request).then(put(KEEP))) : fetch(e.request).then(put(V)).catch(() => caches.match(e.request, { ignoreSearch: true }).then(h => h || caches.match('./'))))
})
