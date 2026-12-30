// Đồng bộ tiến độ và dữ liệu học giữa các máy cùng đăng nhập, và thẻ "Tài khoản" ở Profile.
import { apply } from './backup.js';
import {
  MEMO,
  NEWDATA,
  NOTINVITED,
  cloudOn,
  downloadContent,
  googleOn,
  invite,
  login,
  readInvites,
  readRow,
  readStudy,
  signOut,
  startGoogle,
  uninvite,
  uploadContent,
  writeRow,
} from './cloud.js';
import { put } from './db.js';
import { $, $$, esc, main, toast } from './dom.js';
import { loginForm, wireLogin } from './login.js';
import { merge3, part, same } from './merge.js';
import { go } from './router.js';
import { BODIES, NOTES, PHONE, S, SETS, VER, VIG, app, notesReady, save, setNote } from './state.js';

/* Ghi nhớ lần đồng bộ trước: { id, host, rev, base, content (bản dữ liệu học đang có), sig (dấu vân tay của nó) } */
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
  const row = await readRow('rev');
  const rev = row ? row.rev : 0;
  const mine = part(S);
  if (rev && rev === old.rev && old.base && same(mine, old.base)) return true; // không máy nào đổi gì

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
    if (!(await writeRow(rev, next))) return false; // máy khác vừa ghi, làm lại
    now = rev + 1;
  }
  // Trong lúc chờ mạng có thể đã trả lời thêm câu: gộp lần nữa rồi mới ghi vào máy
  const changed = apply(merge3(send, part(S), next));
  remember({ rev: now, base: next });
  if (changed) {
    quiet = true;
    save();
    quiet = false;
    redraw();
  }
  if (!same(part(S), next)) later();
  return true;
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
  last = 0,
  failed = false,
  reloadLater = false,
  state = '',
  quiet = false;
export const syncNow = () =>
  (running ??= (async () => {
    if (!cloudOn() || !login()) return;
    try {
      failed = false;
      const study = await readStudy();
      if (!study) throw Object.assign(new Error(NOTINVITED), { plain: true });
      if (memo().host !== study.host) remember({ host: study.host });
      let ok = false;
      for (let k = 0; k < 4 && !ok; k++) ok = await round();
      if (!ok) throw new Error('máy khác đang ghi, sẽ tự thử lại');
      await notesReady;
      await receive(study);
      if (study.host === login().id) await send(study.at);
      else localStorage.removeItem(NEWDATA); // người được mời chỉ đọc
      last = Date.now();
      show('');
    } catch (e) {
      failed = true;
      show(
        !login()
          ? 'Phiên đăng nhập đã hết, hãy đăng nhập lại.'
          : navigator.onLine === false || e.name === 'TypeError'
            ? 'Không có mạng. Tiến độ vẫn lưu trên máy, có mạng sẽ gửi.'
            : (e.plain ? '' : 'Chưa đồng bộ được: ') + e.message,
      );
      if (!login()) toast('Phiên đăng nhập đã hết. Mở Profile để đăng nhập lại.');
    }
  })().finally(() => (running = null)));

/* ---------- câu hỏi và note ---------- */
/* Bản chạy trên máy để sửa mã và bản một file lấy dữ liệu từ file của chính nó, nên chỉ gửi, không nhận */
const OWN = !!import.meta.hot || !PHONE;
const byId = (o) => Object.entries(o).sort(([a], [b]) => (a < b ? -1 : 1));
async function fingerprint() {
  const c = content();
  const t = JSON.stringify([
    c.VER,
    c.SETS,
    byId(c.VIG),
    byId(c.BODIES),
    c.NOTES.map((n) => n.id + n.title).sort(),
  ]);
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, '0')).join('');
}

/* Trên tài khoản có bản mới hơn: tải về và dùng ngay, không cắt ngang lúc đang đọc hay đang làm bài */
async function receive(study) {
  const { at } = study;
  if (at <= (memo().content || 0)) return;
  if (OWN) return remember({ content: at, sig: memo().sig || (await fingerprint()) });
  show('Đang tải câu hỏi và note mới…');
  const { BODIES: bodies, ...data } = await downloadContent(study);
  if (data.kind !== 'l3study' || !data.SETS || !bodies) throw new Error('dữ liệu học trên tài khoản bị lỗi');
  const now = content();
  const newQuestions =
    JSON.stringify([now.VER, now.SETS, now.VIG]) !== JSON.stringify([data.VER, data.SETS, data.VIG]);
  await put({ data, bodies, notes: null, info: null });
  for (const n of data.NOTES) setNote(n, bodies[n.id]);
  remember({ content: at, sig: undefined });
  localStorage.removeItem(NEWDATA);
  if (newQuestions) reloadLater = true; // bộ câu hỏi chỉ đổi khi app được mở lại
  redraw();
}

/* Máy này có bản mới, hoặc tài khoản chưa có gì: tự gửi lên. Không đổi gì thì không gửi. */
let looked = false;
async function send(at) {
  const fresh = !!localStorage.getItem(NEWDATA);
  if (app.sess || !isSecureContext || (at && !fresh && (looked || !OWN))) return;
  const sig = await fingerprint();
  const m = memo();
  if (!at || (sig !== m.sig && (fresh || m.sig))) {
    show('Đang gửi câu hỏi và note lên tài khoản…');
    remember({ content: await uploadContent(content()), sig });
  } else remember({ sig });
  localStorage.removeItem(NEWDATA);
  looked = true;
}
/* Vừa đọc note mới từ Obsidian */
export function shareNotes() {
  localStorage.setItem(NEWDATA, '1');
  return syncNow();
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
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return syncNow();
    if (timer) flush();
    else if (reloadLater && !app.sess) location.reload();
  });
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
const status = () =>
  state || (last ? 'Đã đồng bộ lúc ' + new Date(last).toLocaleTimeString('vi-VN') : 'Đang đồng bộ…');
function show(t) {
  state = t;
  const e = $('#sst');
  if (e) e.textContent = status();
  if ($('#syn')) $('#syn').hidden = !failed;
}
export function accountCard() {
  if (!cloudOn()) return '';
  const u = login();
  return `<div class="card">
    <h2 style="margin-top:0">Tài khoản</h2>${
      u
        ? `<p class="sm">Đang đăng nhập: <b>${esc(u.email)}</b>. Câu hỏi, note và tiến độ tự đồng bộ giữa web và iPhone mỗi khi bạn mở app, trả lời câu hỏi hoặc quay lại app.</p>
    <p class="sm mut" id="sst">${esc(status())}</p>
    <div class="row"><button id="syn" ${failed ? '' : 'hidden'}>Thử lại</button>${googleOn() && !u.google ? '<button class="pri" id="lgk">Kết nối Google</button>' : ''}<button id="lgo">Đăng xuất</button></div>
    ${u.google ? '<p class="sm mut">Đã kết nối Google. Máy này tự giữ đăng nhập.</p>' : ''}${inviteBox()}`
        : `<p class="sm">Đăng nhập cùng một tài khoản trên web và iPhone để tiến độ tự đồng bộ. Không đăng nhập thì app vẫn chạy, tiến độ chỉ nằm trên máy này.</p>${loginForm}`
    }</div>`;
}
/* Người được mời: không thấy các ô nạp dữ liệu và Obsidian, vì họ dùng bài học của chủ app */
export const isGuest = () => !!login() && !!memo().host && memo().host !== login().id;

/* Chủ app mời người học cùng: họ đọc được câu hỏi và note, tiến độ của mỗi người vẫn riêng */
const inviteBox = () =>
  memo().host === login().id
    ? `<h3>Học cùng bạn bè</h3>
    <p class="sm">Người bạn mời đăng nhập bằng Google sẽ thấy câu hỏi và note của bạn. Tiến độ của mỗi người vẫn riêng.</p>
    <ul id="ivl" class="sm"></ul>
    <form id="ivf" class="row"><input type="email" id="ive" placeholder="Địa chỉ Gmail của bạn học" required><button>Mời</button></form>`
    : '';
async function drawInvites() {
  if (!$('#ivl')) return;
  try {
    const list = await readInvites();
    if (!$('#ivl')) return;
    $('#ivl').innerHTML = list
      .map((m) => `<li>${esc(m)} <button data-un="${esc(m)}">Bỏ mời</button></li>`)
      .join('');
    $$('#ivl button').forEach(
      (b) =>
        (b.onclick = () =>
          uninvite(b.dataset.un)
            .then(drawInvites)
            .catch((e) => toast('Chưa bỏ mời được: ' + e.message))),
    );
  } catch (e) {
    if ($('#ivl')) $('#ivl').textContent = 'Chưa đọc được danh sách mời: ' + e.message;
  }
}
export function wireAccount(redrawPage) {
  if ($('#ivf')) {
    drawInvites();
    $('#ivf').onsubmit = async (e) => {
      e.preventDefault();
      const mail = $('#ive').value.trim().toLowerCase();
      try {
        await invite(mail);
        $('#ive').value = '';
        toast(`Đã mời ${mail}. Bạn ấy chỉ cần mở app và đăng nhập bằng Google.`);
        await drawInvites();
      } catch (x) {
        toast(x.status === 409 ? 'Địa chỉ này đã được mời.' : 'Chưa mời được: ' + x.message);
      }
    };
  }
  if ($('#lgf'))
    wireLogin(async () => {
      redrawPage();
      await syncNow();
    });
  if (!$('#syn')) return;
  $('#syn').onclick = syncNow;
  if ($('#lgk')) $('#lgk').onclick = () => startGoogle(login().email).catch((e) => toast(e.message));
  $('#lgo').onclick = async () => {
    $('#lgo').disabled = true;
    await Promise.race([syncNow(), new Promise((ok) => setTimeout(ok, 3000))]); // gửi nốt câu vừa làm
    signOut();
    location.reload(); // về trang đăng nhập
  };
}
