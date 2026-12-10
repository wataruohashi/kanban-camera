// 圏外でも開けるよう、アプリの4ファイルをスマホの中に控える。
// 電波があるときは最新版を取りに行き、3秒で返らないか失敗したら控えを使う。写真や看板の内容は扱わない。
const CACHE = 'kanban-camera-1';
const FILES = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png'];
const ROOT = new URL('./', self.location).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('kanban-camera-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  const key = (u.origin + u.pathname).replace(/index\.html$/, '');
  if (e.request.method !== 'GET' || !FILES.some(f => new URL(f, ROOT).href === key)) return;
  const net = fetch(key, {cache: 'no-cache'}).then(async r => {
    if (!r.ok || r.redirected) throw new Error('bad response');
    const copy = r.clone();
    await (await caches.open(CACHE)).put(key, copy);
    return r;
  });
  const saved = () => caches.open(CACHE).then(c => c.match(key));
  e.waitUntil(net.catch(() => {}));
  e.respondWith((async () => {
    const first = await Promise.race([net.catch(() => null), new Promise(r => setTimeout(r, 3000, null))]);
    return first || (await saved()) || net;
  })());
});
