// Đồng bộ tiến độ và dữ liệu học giữa các máy cùng đăng nhập, và thẻ "Tài khoản" ở Profile.
import { apply } from './backup.js';
import { MEMO, cloudOn, downloadContent, login, readRow, signOut, uploadContent, writeRow } from './cloud.js';
import { put } from './db.js';
import { $, esc, main, toast } from './dom.js';
import { loginForm, wireLogin } from './login.js';
import { merge3, part, same } from './merge.js';
import { go } from './router.js';
import { BODIES, NOTES, PHONE, S, SETS, VER, VIG, app, notesReady, save } from './state.js';

/* Ghi nhớ lần đồng bộ trước: { id, rev, base, at (lúc xong), content (bản dữ liệu học đang có) } */
const memo = () => {
  const m = JSON.parse(localStorage.getItem(MEMO) || '{}');
  return m.id === login()?.id ? m : { content: m.id ? 0 : m.content };
};
const remember = (o) => localStorage.setItem(MEMO, JSON.stringify({ ...memo(), id: login().id, ...o }));

/* Dữ liệu học đầy đủ, không kèm tiến độ */
export const content = () => ({
  kind: 'l3study',
  VER,
  SETS: SETS.map((s) => ({ ...s, items: s.items.map(({ si, j, ...q }) => q) })),
  VIG,
  NOTES,
  BODIES,
});

/* ---------- một lần đồng bộ ---------- */
async function round() {
  const old = memo();
  const row = await readRow('rev,content_at');
  const rev = row ? row.rev : 0;
  const mine = part(S);
  if (rev && rev === old.rev && old.base && same(mine, old.base)) return row; // không máy nào đổi gì

  let theirs = part({});
  if (rev) theirs = rev === old.rev && old.base ? old.base : part((await readRow('data')).data);
  // Trên máy trống trơn mà lần trước có dữ liệu: có thể trình duyệt đã xóa, không coi là người dùng xóa
  const lost = !Object.keys(mine.ans).length && Object.keys(old.base?.ans || {}).length > 3;
  const base = old.base && !lost ? old.base : part({});
  const send = part(S);
  // Đang làm bài: bài đang mở trên máy này được giữ nguyên
  const guard = { ...theirs };
  if (app.sess) {
    guard.run = send.run;
    const i = app.sess.mock;
    if (i != null) guard.mock = { ...theirs.mock, [i]: send.mock[i] };
  }
  const next = merge3(base, send, guard);
  let now = rev;
  if (!rev || !same(next, theirs)) {
    if (!(await writeRow(rev, next))) return null; // máy khác vừa ghi, làm lại
    now = rev + 1;
  }
  // Trong lúc chờ mạng có thể đã trả lời thêm câu: gộp lần nữa rồi mới ghi vào máy
  const changed = apply(merge3(send, part(S), next));
  remember({ rev: now, base: next, at: Date.now() });
  if (changed) {
    quiet = true;
    save();
    quiet = false;
    redraw();
  }
  if (!same(part(S), next)) later();
  return { content_at: row ? row.content_at : 0 };
}

/* Vẽ lại các trang có số liệu; trang đang đọc hoặc đang nhập thì để yên */
function redraw() {
  if (
    app.sess ||
    $('#drawer').classList.contains('on') ||
    !/^(home|progress|topics|topic|review|mocks)\b/.test(app.cur)
  )
    return;
  const y = main.scrollTop;
  go(app.cur);
  main.firstChild.classList.remove('in');
  main.scrollTop = y;
}

let running,
  state = '',
  quiet = false;
export const syncNow = () =>
  (running ??= (async () => {
    if (!cloudOn() || !login()) return;
    show('Đang đồng bộ…');
    try {
      let row = null;
      for (let k = 0; k < 4 && !row; k++) row = await round();
      if (row) await getContent(row.content_at || 0);
      show('');
    } catch (e) {
      show(
        !login()
          ? 'Phiên đăng nhập đã hết, hãy đăng nhập lại.'
          : navigator.onLine === false || e.name === 'TypeError'
            ? 'Không có mạng. Tiến độ vẫn lưu trên máy, có mạng sẽ gửi.'
            : 'Chưa đồng bộ được: ' + e.message,
      );
      if (!login()) toast('Phiên đăng nhập đã hết. Mở Profile để đăng nhập lại.');
    }
  })().finally(() => (running = null)));

/* Có dữ liệu học mới trên tài khoản thì tải về. Bản một file cho máy tính có dữ liệu sẵn nên bỏ qua. */
async function getContent(at) {
  if (!PHONE || !at || at <= (memo().content || 0)) return;
  show('Đang tải dữ liệu học mới…');
  const { BODIES: bodies, ...data } = await downloadContent(at);
  if (data.kind !== 'l3study' || !data.SETS || !bodies) throw new Error('dữ liệu học trên tài khoản bị lỗi');
  await put({ data, bodies, notes: null, info: null });
  remember({ content: at });
  if (!app.sess) location.reload();
}

export async function sendContent() {
  await notesReady;
  await syncNow();
  if (!memo().rev) throw new Error(state || 'chưa đồng bộ được tiến độ');
  remember({ content: await uploadContent(content()) });
}
/* Sau khi đọc lại note từ Obsidian: máy khác cũng nhận được, nếu trước đó đã tải dữ liệu lên */
export async function shareNotes() {
  if (!cloudOn() || !login() || !memo().content) return;
  await sendContent();
  toast('Đã gửi note mới lên tài khoản. iPhone sẽ nhận ở lần mở tới.');
}

/* ---------- khi nào đồng bộ ---------- */
let timer = 0;
const later = () => {
  if (quiet || timer || !cloudOn() || !login()) return;
  const m = app.sess && (app.sess.mock != null || app.sess.test); // đồng hồ thi lưu mỗi 5 giây
  timer = setTimeout(flush, m ? 30000 : 2500);
};
const flush = () => {
  clearTimeout(timer);
  timer = 0;
  return syncNow();
};
export function startSync() {
  if (!cloudOn()) return;
  app.saved = later;
  document.addEventListener('visibilitychange', () => (document.hidden ? timer && flush() : syncNow()));
  addEventListener('online', syncNow);
  setInterval(() => !document.hidden && syncNow(), 15000);
  syncNow();
}

/* Xóa tiến độ trên mọi máy: gửi bản trống, không đi qua bước gộp */
export async function wipe() {
  if (!cloudOn() || !login()) return;
  await running;
  for (let k = 0; k < 4; k++) {
    const row = await readRow('rev');
    if (await writeRow(row ? row.rev : 0, part({}))) break;
    if (k === 3) throw new Error('máy khác đang ghi, thử lại sau');
  }
  localStorage.removeItem(MEMO);
}

/* ---------- thẻ Tài khoản ở Profile ---------- */
const status = () => {
  const m = memo();
  return state || (m.at ? 'Đồng bộ xong lúc ' + new Date(m.at).toLocaleString('vi-VN') : 'Chưa đồng bộ.');
};
function show(t) {
  state = t;
  const e = $('#sst');
  if (e) e.textContent = status();
}
export function accountCard() {
  if (!cloudOn()) return '';
  const u = login();
  return `<div class="card">
    <h2 style="margin-top:0">Tài khoản</h2>${
      u
        ? `<p class="sm">Đang đăng nhập: <b>${esc(u.email)}</b>. Tiến độ trên web và iPhone dùng chung tài khoản này.</p>
    <p class="sm mut" id="sst">${esc(status())}</p>
    <div class="row"><button class="pri" id="syn">Đồng bộ ngay</button><button id="scu">Tải dữ liệu học lên</button><button id="lgo">Đăng xuất</button></div>`
        : `<p class="sm">Đăng nhập cùng một tài khoản trên web và iPhone để tiến độ tự đồng bộ. Không đăng nhập thì app vẫn chạy, tiến độ chỉ nằm trên máy này.</p>${loginForm}`
    }</div>`;
}
export function wireAccount(redrawPage) {
  if ($('#lgf'))
    wireLogin(async () => {
      redrawPage();
      await syncNow();
    });
  if (!$('#syn')) return;
  $('#syn').onclick = syncNow;
  $('#scu').onclick = async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    b.textContent = 'Đang tải lên…';
    try {
      await sendContent();
      toast('Đã tải dữ liệu học lên tài khoản. Máy khác đăng nhập là có, không cần chuyển file.');
    } catch (x) {
      toast('Chưa tải lên được: ' + x.message);
    }
    b.disabled = false;
    b.textContent = 'Tải dữ liệu học lên';
  };
  $('#lgo').onclick = () => {
    signOut();
    redrawPage();
  };
}
