// 运营部 APP：只缓存网页外壳（断网也能打开）；数据每次从网上读，读不到时网页自己显示上次的数据。
// 打开时先上网拿新网页，1.5 秒没拿到先用手机里存的。改版时这里的 V 和 index.html 的 APPV 一起改。
const V = 'yunying-v89';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('yunying-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;   // 数据接口不经过缓存
  if (u.pathname.endsWith('/sw.js')) return;
  if (u.pathname.includes('/test/')) return;                                // 11/19 测试版不缓存，永远上网                                // 查新版本用，永远上网
  const net = fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r && r.ok) { const copy = r.clone(); caches.open(V).then(c => c.put(e.request, copy)); }
    return r;
  });
  e.waitUntil(net.then(() => {}, () => {}));
  // 12/29 提速：手机里有存的网页就马上用，不再等网络（以前每次最多干等 1.5 秒）；新网页照样在后台存，版本变了由 checkUpdate 重新载入
  e.respondWith(caches.open(V).then(c => c.match(e.request, { ignoreSearch: true }).then(hit => hit || net.catch(() => c.match('./index.html')))));
});
