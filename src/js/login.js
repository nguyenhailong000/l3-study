// Ô đăng nhập, dùng ở Profile và ở màn hình đầu khi máy chưa có dữ liệu.
import { signIn } from './cloud.js';
import { $ } from './dom.js';

export const loginForm = `<form id="lgf" class="row">
    <input type="email" id="lem" placeholder="Email" autocomplete="username" required>
    <input type="password" id="lpw" placeholder="Mật khẩu" autocomplete="current-password" required>
    <button class="pri">Đăng nhập</button>
  </form><p id="lmsg" class="sm mut"></p>`;
export function wireLogin(done) {
  $('#lgf').onsubmit = async (e) => {
    e.preventDefault();
    const b = $('#lgf button');
    b.disabled = true;
    $('#lmsg').textContent = 'Đang đăng nhập…';
    try {
      await signIn($('#lem').value.trim(), $('#lpw').value);
      await done();
    } catch (x) {
      if ($('#lmsg'))
        $('#lmsg').textContent = /invalid login/i.test(x.message)
          ? 'Email hoặc mật khẩu không đúng.'
          : 'Chưa đăng nhập được: ' + x.message;
    }
    b.disabled = false;
  };
}
