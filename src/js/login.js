// Ô đăng nhập, dùng ở Profile và ở màn hình đầu khi máy chưa có dữ liệu.
import { MEMO, NEWDATA, googleOn, login, signIn, startGoogle } from './cloud.js';
import { kv, put } from './db.js';
import { $ } from './dom.js';

const PROGRESS = 'cfa3app-v1';
const byPassword = `<form id="lgf" class="row">
    <input type="email" id="lem" placeholder="Email" autocomplete="username" required>
    <input type="password" id="lpw" placeholder="Mật khẩu" autocomplete="current-password" required>
    <button class="${googleOn() ? '' : 'pri'}">Đăng nhập</button>
  </form>`;
export const loginForm = `${
  googleOn()
    ? `<p><button type="button" class="pri" id="lgg">Tiếp tục với Google</button></p>
  <details class="sm"><summary>Dùng mật khẩu</summary>${byPassword}</details>`
    : byPassword
}<p id="lmsg" class="sm mut"></p>`;

const say = (t) => $('#lmsg') && ($('#lmsg').textContent = t);
export const loginError = (e) =>
  say(
    /invalid login/i.test(e.message)
      ? 'Email hoặc mật khẩu không đúng.'
      : /signups? not allowed/i.test(e.message)
        ? 'Server đang tắt đăng ký tài khoản mới, nên tài khoản này chưa vào được.'
        : 'Chưa đăng nhập được: ' + e.message,
  );

export function wireLogin(done) {
  if ($('#lgg')) $('#lgg').onclick = () => startGoogle().catch(loginError);
  $('#lgf').onsubmit = async (e) => {
    e.preventDefault();
    const b = $('#lgf button');
    b.disabled = true;
    say('Đang đăng nhập…');
    try {
      await signIn($('#lem').value.trim(), $('#lpw').value);
      if (await switchUser()) return location.reload();
      await done();
    } catch (x) {
      loginError(x);
    }
    b.disabled = false;
  };
}

/* Người khác đăng nhập trên cùng máy: cất tiến độ của người trước, không để lẫn vào tài khoản mới.
   Người trước đăng nhập lại thì tiến độ cất đi được gộp lại. Trả về true nếu đã đổi người. */
export async function switchUser() {
  const last = JSON.parse(localStorage.getItem(MEMO) || '{}').id;
  const id = login().id;
  if (!last || last === id) return false;
  const kept = await kv('kept:' + id);
  await put({
    ['kept:' + last]: localStorage.getItem(PROGRESS),
    ['kept:' + id]: null,
    data: null,
    bodies: null,
    notes: null,
    info: null,
    dir: null,
  });
  if (kept) localStorage.setItem(PROGRESS, kept);
  else localStorage.removeItem(PROGRESS);
  localStorage.removeItem(MEMO);
  localStorage.removeItem(NEWDATA);
  return true;
}
