// 9인제 배구: 인터넷이 끊겨도 앱을 다시 열 수 있게 화면 파일을 기기에 보관해요(2026-12-23, 계획서 1단계).
// 늘 인터넷에서 먼저 받고(새 버전이 바로 보여요), 안 될 때만 보관해 둔 것을 써요. 기록 자체는 IndexedDB에 있어서 여기와 상관없어요.
// 서버 함수(/api/)와 Firebase 서버 요청은 보관하지 않아요.
const CACHE = 'vt-offline-v1';
const CDN = ['https://www.gstatic.com/firebasejs/', 'https://cdn.jsdelivr.net/npm/echarts@', 'https://fonts.googleapis.com/', 'https://fonts.gstatic.com/'];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('vt-offline-') && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === self.location.origin;
  if (same && url.pathname.startsWith('/api/')) return;
  if (!same && !CDN.some(p => req.url.startsWith(p))) return;
  if (req.headers.has('range')) return;
  const nav = req.mode === 'navigate';
  e.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) {
        const copy = res.clone();
        // 주소 뒤 ?login=1 같은 것이 달라도 같은 화면이라 화면은 한 칸에만 보관해요
        caches.open(CACHE).then(c => c.put(nav ? new Request(new URL('./', self.location).href) : req, copy)).catch(() => {});
      }
      return res;
    } catch (err) {
      const c = await caches.open(CACHE);
      const hit = nav ? await c.match(new URL('./', self.location).href) : await c.match(req);
      if (hit) return hit;
      throw err;
    }
  })());
});
