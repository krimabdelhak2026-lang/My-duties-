const PRECACHE = 'wajebati-precache-v1';
const RUNTIME = 'wajebati-runtime';

// الملفات الأولية التي نحجزها عند التثبيت
const PRECACHE_URLS = [
  './',
  './index.html',
  './',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(PRECACHE)
      .then(cache => cache.addAll(PRECACHE_URLS))
  );
});

self.addEventListener('activate', event => {
  clients.claim();
  event.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.map(key => {
        if (key !== PRECACHE && key !== RUNTIME) return caches.delete(key);
      })
    ))
  );
});

// استراتيجية: navigation => cache-first (app shell)
// لطلبات الموارد => شبكة مع fallback إلى الكاش
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  // تجاهل طلبات من نطاقات أخرى (يمكن تعديلها لاحقًا)
  if (url.origin !== location.origin) return;

  // صفحــات التنقل: استجابة من الكاش أولاً
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.match('./index.html').then(resp => resp || fetch(req).then(fetchResp => {
        return caches.open(RUNTIME).then(cache => { cache.put(req, fetchResp.clone()); return fetchResp; });
      })).catch(() => caches.match('./index.html'))
    );
    return;
  }

  // لباقي الموارد: حاول الشبكة ثم fallback للكاش
  event.respondWith(
    fetch(req).then(response => {
      // خزّن نسخة في كاش وقت التشغيل
      return caches.open(RUNTIME).then(cache => { cache.put(req, response.clone()); return response; });
    }).catch(() => caches.match(req))
  );
});

// رسالة بسيطة لتحديث الـ SW من الواجهة (اختياري)
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});