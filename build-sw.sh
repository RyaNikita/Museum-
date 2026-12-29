#!/bin/sh
# Оновлює sw.js: запусти перед кожною публікацією
cd "$(dirname "$0")"
F=$(find . -type f \( -path './js/*' -o -name 'icon-*' -o -name '*.css' -o -name 'manifest.json' -o -name 'index.html' \) ! -path './js/lib/seg/*' ! -name '*.txt' | sort)
P=$(find ./img ./sc ./art -type f | sort)
V=$(cat $F | sha256sum | cut -c1-10); I=$(cat $P | sha256sum | cut -c1-10)
{ echo "const V = 'museum-$V', FILES = ['./',"; echo "$F" | grep -v index.html | sed "s#^\./#  '#; s#\$#',#"; echo "], IMG = 'museum-img-$I', PICS = ["; echo "$P" | sed "s#^\./#  '#; s#\$#',#"; cat <<'J'
], SEG = 'museum-seg-1';
// Графіка лежить окремо: якщо вона не змінилась, нова версія її не завантажує вдруге.
// Вирізання фону (js/lib/seg, 16 МБ) зберігається лише після першої скульптури.
const put = (n, l) => caches.open(n).then(c => c.keys().then(k => k.length < l.length && c.addAll(l.map(f => new Request(f, { cache: 'reload' })))));
self.addEventListener('install', e => e.waitUntil(Promise.all([put(V, FILES), put(IMG, PICS)]).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('museum-') && ![V, IMG, SEG].includes(x)).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const seg = u.pathname.includes('/lib/seg/'), n = seg ? SEG : /\/(img|sc|art)\//.test(u.pathname) ? IMG : V;
  e.respondWith(caches.open(n).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true }).then(r => r || fetch(e.request).then(r => { if (seg && r.ok) c.put(e.request, r.clone()); return r; }))));
});
J
} > sw.js
