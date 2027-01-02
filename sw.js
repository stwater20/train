/* sw.js — 離線快取：網頁用「網路優先」，其他靜態檔用「快取優先、背景更新」 */
const CACHE = 'train-v2';
self.addEventListener('install', e => { self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  // 串流播放由瀏覽器處理 Range，避免把一段音訊當成完整檔案存進快取。
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  const cacheable = url.origin === location.origin || /cdn\.jsdelivr\.net|fonts\.(googleapis|gstatic)\.com/.test(url.host);
  // A release badge must identify the deployment that Pages actually serves.
  if (!cacheable || url.pathname === '/build.json') return;
  // A game retry must not receive the same partial network file or mixed
  // module versions. Keep the usual fast path for other pages and visits.
  if (url.origin === location.origin && url.pathname === '/live/net.json' && req.cache === 'reload') return;
  // 班表需取得最新資料。離線時才退回快取。
  if (url.origin === location.origin && url.pathname === '/live/timetable.json') {
    e.respondWith((async () => {
      const cached = () => caches.match(req).catch(() => undefined);
      let response;
      try { response = await fetch(req, {cache:'no-cache'}); }
      catch (error) { const hit = await cached(); if (hit) return hit; throw error; }
      if (!response.ok) return (await cached()) || response;
      try { await (await caches.open(CACHE)).put(req, response.clone()); } catch {}
      return response;
    })());
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const c = r.clone(); caches.open(CACHE).then(ca => ca.put(req, c)); return r; }).catch(() => caches.match(req).then(r => r || caches.match('/'))));
    return;
  }
  e.respondWith(caches.match(req).then(async hit => {
    let retry = false;
    if (e.clientId && url.origin === location.origin &&
        url.pathname.startsWith('/live/play/') && /\.(?:m?js|css)$/.test(url.pathname)) {
      const client = await self.clients.get(e.clientId).catch(() => null);
      retry = client && new URL(client.url).searchParams.has('playRetry');
    }
    const net = fetch(req, retry ? {cache:'reload'} : {}).then(r => {
      if (r && (r.ok || r.type === 'opaque')) {
        const c = r.clone();
        caches.open(CACHE).then(ca => ca.put(req, c)).catch(() => {});
      }
      return r;
    }).catch(() => hit);
    return retry ? net : hit || net;
  }));
});
