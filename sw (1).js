// Tiene in memoria la grafica dell'app, così si apre subito; i dati dei pacchi arrivano sempre freschi dallo script.
const C = 'pacchi-v2';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C && x !== 'pacchi-cfg').map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // lo script Google non passa di qui
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(C).then(x => x.put(e.request, c)); return r; })
    .catch(() => caches.match(e.request)));
});

// Notifiche: lo script manda un "campanello" vuoto, qui si chiede allo script cosa è cambiato e lo si mostra.
async function mostra() {
  let body = 'Ci sono novità sui tuoi pacchi';
  try {
    const r = await (await caches.open('pacchi-cfg')).match(new URL('cfg', self.registration.scope).href);
    const cfg = await r.json();
    const j = await (await fetch(cfg.API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ k: cfg.KEY, fn: 'apiPushLast', args: [] }) })).json();
    if (j.ok && j.data && j.data.text) body = j.data.text;
  } catch (e) {}
  const n = body.split('\n').length;
  return self.registration.showNotification(n > 1 ? n + ' novità sui tuoi pacchi' : 'Pacchi in arrivo',
    { body: body, icon: 'icon-192.png', tag: 'pacchi', renotify: true, data: { url: self.registration.scope } });
}
self.addEventListener('push', e => e.waitUntil(mostra()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(ws => {
    for (const w of ws) if ('focus' in w) return w.focus();
    return clients.openWindow(e.notification.data.url);
  }));
});
