// Ô đăng nhập, dùng ở trang đăng nhập (welcome.js) và ở Profile.
import { MEMO, NEWDATA, googleOn, login, signIn, startGoogle } from './cloud.js';
import { kv, put } from './db.js';
import { $ } from './dom.js';

const PROGRESS = 'cfa3app-v1';
const G =
  '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const byPassword = `<form id="lgf" class="row">
    <input type="email" id="lem" placeholder="Email" autocomplete="username" required>
    <input type="password" id="lpw" placeholder="Mật khẩu" autocomplete="current-password" required>
    <button class="${googleOn() ? '' : 'pri'}">Đăng nhập</button>
  </form>`;
export const loginForm = `${
  googleOn()
    ? `<button type="button" id="lgg" class="gg">${G}Tiếp tục với Google</button>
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
  if ($('#lgg'))
    $('#lgg').onclick = () =>
      startGoogle().catch((e) => {
        $('.lg details')?.setAttribute('open', '');
        loginError(e);
      });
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
  localStorage.removeItem('l3-note-edits-mau'); // bản sửa note của ui/edit.js, kẻo lẫn sang người sau
  return true;
}
