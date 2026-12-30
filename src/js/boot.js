// Chạy đầu tiên trên điện thoại và khi sửa mã: nạp dữ liệu, rồi mới mở app (main.js).
// Bản một file cho máy tính không dùng file này, vì dữ liệu đã nằm sẵn trong file.
import { MEMO, NEWDATA, cloudOn, downloadContent, login, readRow } from './cloud.js';
import { kv, put } from './db.js';
import { loginForm, wireLogin } from './login.js';

window.PHONE = true;
const DEV = !!import.meta.hot; // chỉ đúng khi chạy "npm run dev"

/* ---------- nạp file dữ liệu người dùng chọn ---------- */
const say = (t) => {
  const m = document.getElementById('msg');
  if (m) m.textContent = t;
};
// Note chiếm 2/3 dung lượng nên cất riêng: mở app chỉ đọc phần câu hỏi, note đọc sau khi Home đã hiện
const split = ({ BODIES, ...data }) => ({ data, bodies: BODIES });
window.loadData = async (f) => {
  if (!f) return;
  say('Đang nạp dữ liệu…');
  try {
    const o = JSON.parse(await f.text());
    if (o.kind !== 'l3study' || !o.SETS) throw 0;
    const { progress, ...data } = o;
    await put({ ...split(data), ...(progress && { incoming: progress }) });
    localStorage.setItem(NEWDATA, '1');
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
  // Mỗi lần mở chỉ đi một trong hai đường: có sw.js mới thì nó tự thay cả bộ file (controllerchange),
  // không thì nhờ bản đang chạy so từng file. Chạy cả hai cùng lúc có thể làm app treo khi mở.
  sw.register('sw.js')
    .then((r) => r.update())
    .then((r) => r.installing || r.waiting || (r.active && r.active.postMessage('check')))
    .catch(() => {});
}

/* ---------- lấy dữ liệu học từ tài khoản ---------- */
async function fromAccount() {
  document.getElementById('lmsg').textContent = 'Đang tải dữ liệu học…';
  const at = (await readRow('content_at'))?.content_at;
  if (!at)
    throw new Error(
      'tài khoản chưa có dữ liệu học. Hãy đăng nhập trên máy đã có dữ liệu trước, máy đó sẽ tự gửi lên',
    );
  await put(split(await downloadContent(at)));
  localStorage.setItem(MEMO, JSON.stringify({ id: login().id, content: at }));
  if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
  location.reload();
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
      <div class="mut">Máy này chưa có dữ liệu. ${cloudOn() ? 'Dữ liệu chỉ mở được bằng tài khoản của bạn.' : 'Dữ liệu chỉ nằm trên máy của bạn, không có trên web.'}</div>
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
      ${cloudOn() ? `<p>Đăng nhập để lấy dữ liệu và tiến độ từ tài khoản.</p>${loginForm}<p>Hoặc nạp từ file:</p>` : ''}
      <p>Trên máy tính: mở app, vào tab <b>Profile</b>, bấm <b>Tạo file cho điện thoại</b>. Chuyển file <b>l3-study-data.json</b> sang điện thoại, rồi chọn ở đây.</p>
      <input type="file" id="first" accept=".json,application/json">
      <p id="msg" class="sm mut"></p>
    </div>
  </div>`;
  document.getElementById('first').onchange = (e) => window.loadData(e.target.files[0]);
  if (cloudOn()) wireLogin(fromAccount);
}

/* ---------- khởi động ---------- */
async function run() {
  serviceWorker();
  let data = null;
  // Khi sửa mã: đọc thẳng file trong thư mục private, thư mục này không bao giờ lên GitHub
  if (DEV)
    data = await fetch('private/l3-study-data.json')
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  if (!data) data = await kv('data').catch(() => null);
  if (!data) return firstRun();
  if (data.BODIES && !DEV) await put(split(data)).catch(() => {}); // dữ liệu nạp từ bản cũ
  window.DATA = data;
  await import('./main.js');
  const p = await kv('incoming');
  if (p) {
    window.mergeIn(p);
    await put({ incoming: null });
  }
}
run();
