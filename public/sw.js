/* 离线缓存：断网时还能打开，但**一律先走网络，失败再回缓存**。
 * 为什么不缓存优先：题库是会变的（加章、改题、修错），缓存优先会让页面一直拿旧数据。
 * 只在 HTTPS / localhost 下可用，手机走局域网 HTTP 时没有 SW，离线靠 quiz-offline.html。
 *
 * 两个历史坑，别再踩：
 * 1) CORE 里曾经写着 ./app.js —— 那个文件早就拆成 js/*.js 了，预缓存清单和实际文件对不上，
 *    离线时脚本全丢。test/verify_quiz.js 现在会静态校验这份清单与 index.html 的 script 列表一致。
 * 2) 缓存键曾经直接用完整 URL，而 server.js 会改写资源地址带上 ?v=<mtime>。
 *    版本号一变 URL 就变，缓存永远命中不到，等于每次更新后离线全 miss。
 *    现在统一按「origin + pathname」存和取，?v= 不参与缓存键。
 */
const CACHE = 'quiz-cache-v4';
const CORE = [
  './',
  './index.html',
  './styles.css',
  './srs.js',
  './js/core.js',
  './js/store.js',
  './js/home.js',
  './js/quiz.js',
  './js/views.js',
  './js/app.js',
  './manifest.webmanifest',
  './icon.svg',
  './data/index.json'   // 各章 chNN.json 由下面的 fetch 钩子在访问后缓存
];

/* 去掉 ?v= 的缓存键 */
function cacheKey(req) {
  const u = new URL(req.url);
  return new Request(u.origin + u.pathname, { method: 'GET' });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.all(CORE.map((url) => cache.add(url).catch(() => null)));
      await self.skipWaiting();
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(async (keys) => {
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.includes('/api/')) return;   // 同步接口永远走网络

  const key = cacheKey(req);

  event.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(key, copy)).catch(() => {});
      }
      return res;
    } catch (err) {
      const cached = await caches.match(key);
      if (cached) return cached;
      if (req.mode === 'navigate') {
        const page = (await caches.match('./index.html')) || (await caches.match('./'));
        if (page) return page;
      }
      throw err;
    }
  })());
});