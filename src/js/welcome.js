// Màn hình đầu khi chưa đăng nhập: chỉ có đăng nhập. Ai được mời thì vào thẳng app.
import { MEMO, cloudOn, downloadContent, login, readStudy, signOut } from './cloud.js';
import { kv, put } from './db.js';
import { esc } from './dom.js';
import { loginError, loginForm, wireLogin } from './login.js';

const $ = (id) => document.getElementById(id);

/* Nền trang đăng nhập: bản đồ nhiệt 36 LM. Ô to là LM nhiều điểm; màu chỉ để trang trí. */
const WEIGHTS = [9.2, 6.57, 10.75, 11, 6.67, 3.3]; // điểm mỗi LM của từng môn
const COUNT = [5, 7, 8, 3, 3, 10];
function tiles(w, h) {
  let a = COUNT.flatMap((n, s) => Array.from({ length: n }, (_, i) => ({ s, n: i + 1, p: WEIGHTS[s] })));
  const sum = a.reduce((t, i) => t + i.p, 0);
  a = a.sort((m, n) => n.p - m.p).map((i) => ({ i, v: (i.p / sum) * w * h }));
  const out = [];
  let x = 0,
    y = 0;
  while (a.length) {
    const side = Math.min(w, h);
    let row = [],
      best = 1e9;
    while (a.length) {
      const t = [...row, a[0]],
        v = t.reduce((n, k) => n + k.v, 0),
        r = Math.max(...t.map((k) => Math.max((side * side * k.v) / (v * v), (v * v) / (side * side * k.v))));
      if (r > best) break;
      best = r;
      row = t;
      a.shift();
    }
    const thick = row.reduce((n, k) => n + k.v, 0) / side;
    let o = 0;
    for (const k of row) {
      const len = k.v / thick;
      out.push(
        w >= h ? { ...k.i, x, y: y + o, w: thick, h: len } : { ...k.i, x: x + o, y, w: len, h: thick },
      );
      o += len;
    }
    if (w >= h) [x, w] = [x + thick, w - thick];
    else [y, h] = [y + thick, h - thick];
  }
  return out;
}
const heat = (t) => {
  const v = (t.n * 37 + t.s * 23) % 95;
  return 'h' + (!v ? 0 : v < 30 ? 1 : v < 45 ? 2 : v < 60 ? 3 : v < 75 ? 4 : 5);
};

const draw = (html) => {
  // giao diện chưa chạy nên tự đọc lựa chọn sáng/tối
  const th = JSON.parse(localStorage.getItem('cfa3app-v1') || '{}').th || 'light';
  const dark = th === 'dark' || (th === 'auto' && matchMedia('(prefers-color-scheme:dark)').matches);
  document.documentElement.dataset.t = dark ? 'dark' : 'light';
  document.body.classList.add('b', 'ent');
  const w = innerWidth,
    h = innerHeight;
  $('main').innerHTML = `<div class="lg"><div class="bgm">${tiles(w, h)
    .map(
      (t) =>
        `<i class="${heat(t)}" style="left:${t.x}px;top:${t.y}px;width:${t.w - 2}px;height:${t.h - 2}px;--d:${(t.x + t.y) / (w + h)}"></i>`,
    )
    .join('')}</div><div class="lb">${html}</div></div>`;
};
const HELLO = `<h1>Xin chào, mừng bạn đến với L3 Study</h1><p>Bài đọc, câu hỏi, mock và lịch học CFA Level III ở cùng một chỗ. Đăng nhập một lần, tiến độ theo bạn sang mọi máy.</p>`;

/* Đăng nhập xong: máy đã có dữ liệu thì mở luôn, chưa có thì tải về */
async function enter() {
  if (await kv('data')) return location.reload();
  draw(HELLO + '<p class="mut" id="lmsg" role="status">Đang mở bài học của bạn…</p>');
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
  draw(`<h1>${esc(title)}</h1><p>${esc(login().email)}</p><p>${esc(why)}</p>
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
      ? HELLO + loginForm
      : HELLO +
          '<p>Chép file <b>l3-study-data.json</b> vào thư mục <b>private</b>, chạy "npm run dev", rồi tải lại trang.</p>',
  );
  if (!cloudOn()) return;
  wireLogin(enter);
  if (error) loginError(error);
}
