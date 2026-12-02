// Ordem Paranormal RPG · service worker (cache do aplicativo; a campanha sempre vem do servidor)
const V = 'op-v33', SHELL = ['/fundo/papel.jpg', '/fundo/couro.jpg', '/fundo/grao.png', '/', '/op.css', '/ficha.css', '/tema.css', '/v3.css', '/v3.js', '/surreal.css', '/surreal.js', '/v5.css', '/v5.js', '/susto.js', '/v6.css', '/v6.js', '/v7.css', '/v7.js', '/v8.css', '/leitor.css', '/acess.css', '/wizard.js', '/dados3d.js', '/mapa3d.js', '/guia.js', '/leitor.js', '/acess.js', '/regras.js', '/livro.js', '/ficha.js', '/perfil.js', '/manifest.json', '/arte/icon-192.png', '/arte/selo.svg'];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const nav = r.mode === 'navigate', key = nav ? '/' : r, media = /^\/(arte|fundo|vendor)\//.test(u.pathname);
  e.respondWith((async () => {
    const c = await caches.open(V);
    if (media) { const h = await c.match(r); if (h) return h; const n = await fetch(r); if (n.ok) c.put(r, n.clone()); return n }
    try { const n = await fetch(r); if (n.ok && (nav || SHELL.includes(u.pathname))) c.put(key, n.clone()); return n }
    catch (err) { const h = await c.match(key); if (h) return h; throw err }
  })());
});
