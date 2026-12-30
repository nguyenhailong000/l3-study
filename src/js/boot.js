// Chạy đầu tiên trên điện thoại và khi sửa mã: nạp dữ liệu, rồi mới mở app (main.js).
// Bản một file cho máy tính không dùng file này, vì dữ liệu đã nằm sẵn trong file.
import {
  MEMO,
  NEWDATA,
  NOTINVITED,
  cloudOn,
  downloadContent,
  finishGoogle,
  login,
  readStudy,
} from './cloud.js';
import { kv, put } from './db.js';
import { toast } from './dom.js';
import { loginError, loginForm, switchUser, wireLogin } from './login.js';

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
  const study = await readStudy();
  if (!study) throw new Error(NOTINVITED);
  if (!study.at)
    throw new Error(
      'chưa có dữ liệu học trên server. Hãy đăng nhập trên máy đã có dữ liệu trước, máy đó sẽ tự gửi lên',
    );
  await put(split(await downloadContent(study)));
  localStorage.setItem(MEMO, JSON.stringify({ id: login().id, content: study.at }));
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
    ? 'Trong Safari, bấm nút Chia sẻ, chọn <b>Thêm vào MH chính</b>, rồi đăng nhập trong app vừa tạo: Safari và app giữ đăng nhập riêng.'
    : 'Trong Chrome, mở menu ⋮, chọn <b>Cài đặt ứng dụng</b> hoặc <b>Thêm vào màn hình chính</b>.';
  const file = `<p>Trên máy tính: mở app, vào tab <b>Profile</b>, bấm <b>Tạo file cho điện thoại</b>. Chuyển file <b>l3-study-data.json</b> sang máy này, rồi chọn ở đây.</p>
      <input type="file" id="first" accept=".json,application/json">
      <p id="msg" class="sm mut"></p>`;
  const install =
    inst || DEV ? '' : `<div class="card"><h2>Đưa app ra màn hình chính</h2><p>${how}</p></div>`;
  document.getElementById('main').innerHTML = `<div class="wrap first">
    <div class="hero"><h1>L3 Study</h1><div class="mut">CFA Level III: câu hỏi, mock và note</div></div>
    ${
      DEV
        ? '<div class="card"><h2>Đang chạy trên máy để sửa mã</h2><p>Chép file <b>l3-study-data.json</b> vào thư mục <b>private</b> rồi tải lại trang.</p></div>'
        : ''
    }
    ${
      cloudOn()
        ? `<div class="card"><h2>Đăng nhập</h2>${loginForm}</div>
    ${install}
    <details class="sm"><summary>Nạp dữ liệu từ file</summary>${file}</details>`
        : `${install}<div class="card"><h2>Nạp dữ liệu</h2>${file}</div>`
    }
  </div>`;
  document.getElementById('first').onchange = (e) => window.loadData(e.target.files[0]);
  if (cloudOn()) wireLogin(fromAccount);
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
  if (!data) {
    firstRun();
    if (failed) loginError(failed);
    else if (cloudOn() && login()) await fromAccount().catch(loginError); // đã đăng nhập thì khỏi bấm gì nữa
    return;
  }
  if (data.BODIES && !DEV) await put(split(data)).catch(() => {}); // dữ liệu nạp từ bản cũ
  window.DATA = data;
  await import('./main.js');
  if (failed) toast('Chưa đăng nhập được: ' + failed.message);
  const p = await kv('incoming');
  if (p) {
    window.mergeIn(p);
    await put({ incoming: null });
  }
}
run();
