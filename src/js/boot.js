// Chạy đầu tiên trên điện thoại và khi sửa mã: nạp dữ liệu, rồi mới mở app (main.js).
// Bản một file cho máy tính không dùng file này, vì dữ liệu đã nằm sẵn trong file.
window.PHONE = true;
const DEV = !!import.meta.hot; // chỉ đúng khi chạy "npm run dev"

/* ---------- bộ nhớ IndexedDB trên máy ---------- */
const open = () =>
  new Promise((ok, no) => {
    const r = indexedDB.open('cfa3app', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });
const kv = async (k, v) => {
  const d = await open();
  return new Promise((ok, no) => {
    const t = d.transaction('kv', v === undefined ? 'readonly' : 'readwrite');
    const s = t.objectStore('kv');
    const r = v === undefined ? s.get(k) : s.put(v, k);
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => no(t.error);
  });
};

/* ---------- nạp file dữ liệu người dùng chọn ---------- */
const say = (t) => {
  const m = document.getElementById('msg');
  if (m) m.textContent = t;
};
window.loadData = async (f) => {
  if (!f) return;
  say('Đang nạp dữ liệu…');
  try {
    const o = JSON.parse(await f.text());
    if (o.kind !== 'l3study' || !o.SETS) throw 0;
    const p = o.progress;
    delete o.progress;
    await kv('data', o);
    if (p) await kv('incoming', p);
    if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
    location.reload();
  } catch (e) {
    const t =
      e && e.name === 'QuotaExceededError'
        ? 'Máy không đủ chỗ trống để lưu dữ liệu.'
        : 'File không đúng. Hãy chọn l3-study-data.json tạo từ app trên máy tính.';
    say(t);
    if (!document.getElementById('msg')) alert(t);
  }
};

/* ---------- cập nhật bản mới, chỉ trên link thật ---------- */
function serviceWorker() {
  if (DEV || !('serviceWorker' in navigator)) return;
  const sw = navigator.serviceWorker;
  let busy = false;
  const reload = () => {
    if (busy || document.body.classList.contains('exm')) return; // đang làm bài thì để lần sau
    busy = true;
    location.reload();
  };
  if (sw.controller) sw.addEventListener('controllerchange', reload);
  sw.addEventListener('message', (e) => e.data === 'updated' && reload());
  sw.register('sw.js')
    .then(() => sw.ready)
    .then((r) => r.active.postMessage('check'))
    .catch(() => {});
}

/* ---------- màn hình khi chưa có dữ liệu ---------- */
function firstRun() {
  const inst = matchMedia('(display-mode:standalone)').matches || navigator.standalone;
  const ios =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const how = ios
    ? 'Trong Safari, bấm nút Chia sẻ, chọn <b>Thêm vào MH chính</b>. Sau đó mở app từ biểu tượng vừa tạo rồi mới nạp dữ liệu, vì dữ liệu nạp trong Safari không sang app.'
    : 'Trong Chrome, mở menu ⋮, chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>.';
  document.getElementById('main').innerHTML = `<div class="wrap">
    <div class="hero" style="margin:8px 0 14px">
      <h1>L3 Study</h1>
      <div class="mut">App chưa có dữ liệu. Dữ liệu chỉ nằm trên máy của bạn, không có trên web.</div>
    </div>
    ${
      DEV
        ? `<div class="card" style="margin-bottom:14px"><h2 style="margin-top:0">Đang chạy trên máy để sửa mã</h2><p>Chép file <b>l3-study-data.json</b> vào thư mục <b>private</b> rồi tải lại trang.</p></div>`
        : inst
          ? ''
          : `<div class="card" style="margin-bottom:14px"><h2 style="margin-top:0">1. Cài app trước</h2><p>${how}</p></div>`
    }
    <div class="card">
      <h2 style="margin-top:0">${inst || DEV ? '' : '2. '}Nạp dữ liệu</h2>
      <p>Trên máy tính: mở app, vào tab <b>Profile</b>, bấm <b>Tạo file cho điện thoại</b>. Chuyển file <b>l3-study-data.json</b> sang điện thoại, rồi chọn ở đây.</p>
      <input type="file" id="first" accept=".json,application/json">
      <p id="msg" class="sm mut"></p>
    </div>
  </div>`;
  document.getElementById('first').onchange = (e) => window.loadData(e.target.files[0]);
}

/* ---------- khởi động ---------- */
const script = (u) =>
  new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = u;
    s.onload = ok;
    s.onerror = no;
    document.body.append(s);
  });

async function run() {
  serviceWorker();
  let data = null;
  // Khi sửa mã: đọc thẳng file trong thư mục private, thư mục này không bao giờ lên GitHub
  if (DEV)
    data = await fetch('private/l3-study-data.json')
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  if (!data)
    try {
      data = await kv('data');
    } catch (e) {}
  if (!data) return firstRun();
  window.DATA = data;
  await Promise.all([script('vendor/markdown-it.min.js'), script('vendor/katex.min.js')]);
  await import('./main.js');
  const p = await kv('incoming');
  if (p) {
    window.mergeIn(p);
    await kv('incoming', null);
  }
}
run();
