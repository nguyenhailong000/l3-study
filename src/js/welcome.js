// Màn hình đầu khi chưa đăng nhập: chỉ có đăng nhập. Ai được mời thì vào thẳng app.
import { MEMO, cloudOn, downloadContent, login, readStudy, signOut } from './cloud.js';
import { kv, put } from './db.js';
import { esc } from './dom.js';
import { loginError, loginForm, wireLogin } from './login.js';

const $ = (id) => document.getElementById(id);
const draw = (html) => {
  // giao diện chưa chạy nên tự đọc lựa chọn sáng/tối
  const saved = JSON.parse(localStorage.getItem('cfa3app-v1') || '{}');
  document.documentElement.dataset.t = saved.plan && !saved.dark ? 'light' : 'dark';
  $('main').innerHTML = `<div class="wel"><img src="icon-192.png" alt="" width="76" height="76">
    <h1>L3 Study</h1>${html}</div>`;
};

/* Đăng nhập xong: máy đã có dữ liệu thì mở luôn, chưa có thì tải về */
async function enter() {
  if (await kv('data')) return location.reload();
  draw('<p class="mut" id="lmsg" role="status">Đang mở bài học của bạn…</p>');
  try {
    const study = await readStudy();
    if (!study)
      return blocked('Tài khoản này chưa được mời', 'Nhờ chủ app thêm đúng địa chỉ này, rồi bấm Thử lại.');
    if (!study.at)
      return blocked(
        'Chưa có bài học',
        'Chủ app chưa đưa bài học lên. Máy có bài học sẽ tự gửi khi được mở.',
      );
    await put(await split(study));
    localStorage.setItem(MEMO, JSON.stringify({ id: login().id, host: study.host, content: study.at }));
    if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
    location.reload();
  } catch (e) {
    if (!login()) return welcome(e);
    blocked('Chưa tải được bài học', navigator.onLine ? e.message : 'Máy đang không có mạng.');
  }
}
const split = async (study) => {
  const { BODIES, ...data } = await downloadContent(study);
  return { data, bodies: BODIES };
};

function blocked(title, why) {
  draw(`<h2>${esc(title)}</h2><p class="mut">${esc(login().email)}</p><p>${esc(why)}</p>
    <button class="pri" id="wtry">Thử lại</button><button id="wout">Dùng tài khoản khác</button>`);
  $('wtry').onclick = enter;
  $('wout').onclick = () => {
    signOut();
    welcome();
  };
}

export function welcome(error) {
  if (cloudOn() && login()) return enter();
  draw(
    cloudOn()
      ? `<p class="mut">Câu hỏi, mock và note cho CFA Level III</p>${loginForm}`
      : '<p>Chép file <b>l3-study-data.json</b> vào thư mục <b>private</b>, chạy "npm run dev", rồi tải lại trang.</p>',
  );
  if (!cloudOn()) return;
  wireLogin(enter);
  if (error) loginError(error);
}
