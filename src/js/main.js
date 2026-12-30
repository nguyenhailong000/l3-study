// Điểm khởi động: phím tắt, rồi mở trang Home.
import { startSync, syncNow } from './account.js';
import { merge } from './backup.js';
import { kv } from './db.js';
import { $ } from './dom.js';
import { closeD } from './drawer.js';
import { choose, submit } from './pages/exam.js';
import { draw, quick } from './pages/test.js';
import { go } from './router.js';
import { BODIES, Q, S, SETS, VER, app, notesReady, save } from './state.js';
import { ordered, wrongList } from './stats.js';
import { applyNotes, sync, walk } from './sync.js';
import { look } from './theme.js';

window.mergeIn = (p) => {
  merge(p);
  save();
  look();
  go('home');
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if ($('#zoom').classList.contains('on')) {
      $('#zoom').classList.remove('on');
      $('#zoom').innerHTML = '';
      return;
    }
    const p = $('#pal');
    if (p) p.style.display = 'none';
    return closeD();
  }
  if (
    !app.sess ||
    /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) ||
    (e.key === 'Enter' && e.target.tagName === 'BUTTON') ||
    e.ctrlKey ||
    e.metaKey ||
    $('#drawer').classList.contains('on')
  )
    return;
  const k = e.key.toLowerCase();
  const o = { a: 'A', b: 'B', c: 'C', 1: 'A', 2: 'B', 3: 'C' }[k];
  if (o) choose(o);
  else if (k === 'enter') {
    e.preventDefault();
    const f = e.target.dataset && e.target.dataset.o;
    f ? choose(f) : submit();
  } else if (k === 'arrowright') $('#nx') && $('#nx').click();
  else if (k === 'arrowleft') $('#pv') && $('#pv').click();
  else if (k === 'f') $('#flg') && $('#flg').click();
});
look();
go('home');
// Khi chạy "npm run dev": lưu file xong vẫn ở lại đúng trang đang xem
if (import.meta.hot) {
  const view = sessionStorage.getItem('dev-view');
  if (view) go(view);
  import.meta.hot.on('vite:beforeFullReload', () => sessionStorage.setItem('dev-view', app.cur));
}
notesReady
  .then(() => kv('notes'))
  .then(async (n) => {
    const inf = await kv('info');
    if (n && inf && inf.ver === VER) {
      applyNotes(n);
      if (!app.sess) go(app.cur);
    }
    const h = await kv('dir');
    if (h && h.queryPermission && (await h.queryPermission({ mode: 'read' })) === 'granted')
      await sync(await walk(h, '', []), true);
  })
  .catch(() => {});

// Mở Console và gõ L3 để xem dữ liệu, ví dụ L3.S là tiến độ, L3.go('test') để mở tab Test.
window.L3 = { S, Q, SETS, BODIES, go, look, draw, quick, merge, wrongList, ordered, app, syncNow };
startSync();
