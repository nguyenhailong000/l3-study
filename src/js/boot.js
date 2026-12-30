// Chạy đầu tiên trên điện thoại và khi sửa mã: nạp dữ liệu, rồi mới mở app (ui.js).
// Bản một file cho máy tính không dùng file này, vì dữ liệu đã nằm sẵn trong file.
import { NEWDATA, cloudOn, finishGoogle, login } from './cloud.js';
import { kv, put } from './db.js';
import { toast } from './dom.js';
import { switchUser } from './login.js';
import { welcome } from './welcome.js';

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
    if (busy || /\bv-(q|note)\b/.test(document.body.className)) return; // đang làm bài thì để lần sau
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

/* ---------- khởi động ---------- */
async function run() {
  serviceWorker();
  let failed = null;
  if (cloudOn())
    try {
      if (await finishGoogle()) await switchUser();
    } catch (e) {
      failed = e;
    }
  let data = null;
  // Khi sửa mã: đọc thẳng file trong thư mục private, thư mục này không bao giờ lên GitHub
  if (DEV)
    data = await fetch('private/l3-study-data.json')
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  if (!data) data = await kv('data').catch(() => null);
  // Như một app thật: chưa đăng nhập thì chỉ thấy trang đăng nhập. Khi sửa mã thì mở thẳng.
  if (!data || (cloudOn() && !login() && !DEV)) return welcome(failed);
  if (data.BODIES && !DEV) await put(split(data)).catch(() => {}); // dữ liệu nạp từ bản cũ
  window.DATA = data;
  await (
    await import('./ui.js')
  ).ready;
  if (failed) toast('Chưa kết nối được Google: ' + failed.message);
  const p = await kv('incoming');
  if (p) {
    window.mergeIn(p);
    await put({ incoming: null });
  }
}
run();
