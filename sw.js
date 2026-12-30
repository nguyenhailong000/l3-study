// Giúp app chạy khi không có mạng và tự cập nhật.
// Mở app: hiện ngay bản đã lưu trên máy. Sau đó so từng file với bản trên web;
// file nào khác thì tải cả bộ mới rồi báo app tải lại. Không cần đổi số phiên bản khi sửa mã.
const CACHE = 'l3-app';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  'src/css/base.css',
  'src/css/components.css',
  'src/css/exam.css',
  'src/css/fonts.css',
  'src/css/heat.css',
  'src/css/home.css',
  'src/css/motion.css',
  'src/css/nav.css',
  'src/css/notes.css',
  'src/css/phone.css',
  'src/css/tokens.css',
  'src/fonts/inter-latin-italic.woff2',
  'src/fonts/inter-latin.woff2',
  'src/fonts/inter-vietnamese-italic.woff2',
  'src/fonts/inter-vietnamese.woff2',
  'src/fonts/stix-two-math.woff2',
  'src/js/account.js',
  'src/js/backup.js',
  'src/js/boot.js',
  'src/js/cloud.js',
  'src/js/config.js',
  'src/js/db.js',
  'src/js/dom.js',
  'src/js/drawer.js',
  'src/js/figures.js',
  'src/js/heatmap.js',
  'src/js/icons.js',
  'src/js/login.js',
  'src/js/main.js',
  'src/js/merge.js',
  'src/js/pages/exam.js',
  'src/js/pages/home.js',
  'src/js/pages/mocks.js',
  'src/js/pages/notes.js',
  'src/js/pages/profile.js',
  'src/js/pages/progress.js',
  'src/js/pages/result.js',
  'src/js/pages/review.js',
  'src/js/pages/search.js',
  'src/js/pages/test.js',
  'src/js/pages/topics.js',
  'src/js/router.js',
  'src/js/state.js',
  'src/js/stats.js',
  'src/js/sync.js',
  'src/js/theme.js',
  'src/js/welcome.js',
  'vendor/katex.min.js',
  'vendor/markdown-it.min.js',
];

const get = (u) => fetch(new Request(u, { cache: 'no-cache' }));
const all = async (list) => {
  const res = await Promise.all(list.map(get));
  if (res.some((r) => !r.ok)) throw new Error('thiếu file');
  return res;
};
// Ghi vào máy với "no-cache", để trình duyệt luôn hỏi lại file này thay vì dùng bản cũ nó tự nhớ
const put = async (c, u, r) => {
  const h = new Headers(r.headers);
  h.set('Cache-Control', 'no-cache');
  await c.put(u, new Response(await r.arrayBuffer(), { headers: h }));
};
const same = (a, b) => {
  if (!a || a.byteLength !== b.byteLength) return false;
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  return x.every((v, i) => v === y[i]);
};

self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      const res = await all(FILES); // tải đủ cả bộ rồi mới ghi, để không lẫn hai phiên bản
      const c = await caches.open(CACHE);
      await Promise.all(FILES.map((u, i) => put(c, u, res[i])));
      await self.skipWaiting();
    })(),
  ),
);

self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k.startsWith('l3-') && k !== CACHE) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);

self.addEventListener('message', (e) => {
  if (e.data === 'check') e.waitUntil(check(e.source).catch(() => {})); // không có mạng thì thôi
});
async function check(client) {
  const c = await caches.open(CACHE);
  const res = await all(FILES);
  let changed = false;
  for (let i = 0; i < FILES.length && !changed; i++) {
    const old = await c.match(FILES[i]);
    changed = !same(old && (await old.arrayBuffer()), await res[i].clone().arrayBuffer());
  }
  if (!changed) return;
  await Promise.all(FILES.map((u, i) => put(c, u, res[i])));
  client.postMessage('updated');
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches
      .open(CACHE)
      .then((c) => c.match(e.request, { ignoreSearch: true }))
      .then((r) => r || fetch(e.request)),
  );
});
