// Mở giao diện "Bản đồ nhiệt": chuẩn bị dữ liệu và tiến độ, rồi nạp các file trong src/ui.
// Các file src/ui là script thường, dùng chung biến với nhau; real.js nối chúng với tiến độ đã lưu.
import { logout, startSync, syncNow, syncState } from './account.js';
import { merge } from './backup.js';
import { cloudOn, login, readCalendar, startGoogle } from './cloud.js';
import { kv, put } from './db.js';
import { esc, toast } from './dom.js';
import { BODIES, KEY, NOTES, S, SETS, VER, VIG, app, notesReady, save } from './state.js';
import { isWrong, mday, res, streak } from './stats.js';
import { applyNotes, autoVault, pick } from './sync.js';

const FILES = ['core', 'prac', 'views', 'hoc', 'edit', 'chart', 'lich', 'real', 'motion'];
const script = (name, src = `src/ui/${name}.js`) =>
  new Promise((ok, no) => {
    const el = document.createElement('script');
    const inline = document.getElementById('ui-' + name); // bản một file cho máy tính mang sẵn mã
    if (inline) el.textContent = inline.textContent;
    else {
      el.src = src;
      el.async = false; // chạy đúng thứ tự
      el.onload = ok;
      el.onerror = () => no(new Error('không tải được ' + src));
    }
    document.body.append(el);
    if (inline) ok();
  });

/* Chia note của mỗi LM thành bài nhỏ theo đề mục h3 (w: số từ, để ước tính phút đọc; s: các mục con),
   và thay tên bài bằng tên trong mục lục sách. Trả về bản sao: BODIES gốc giữ nguyên để đồng bộ. */
function lessons() {
  const T = window.L3T,
    D = { SETS, VIG, NOTES, BODIES: {}, LES: {} };
  const names = {};
  D.scn = []; // mã vẽ hình tương tác đi kèm bài học, trong dữ liệu riêng
  const box = document.createElement('template');
  for (const [id, body] of Object.entries(BODIES)) {
    let b = body.replace(/<script type="text\/x-scn">([\s\S]*?)<\/script>/g, (_, js) => {
      D.scn.push(js);
      return '';
    });
    const at = [...b.matchAll(/<h3 id=/g)].map((m) => m.index);
    if (!at.length || at[0] > 0) at.unshift(0);
    const list = at.map((a, i) => {
      const c = b.slice(a, at[i + 1] ?? b.length),
        h = c.match(/^<h3 id="([^"]+)">([\s\S]*?)<\/h3>/);
      box.innerHTML = c
        .replace(/<svg[\s\S]*?<\/svg>|<annotation[\s\S]*?<\/annotation>|<img[^>]*>/g, ' ')
        .replace(/</g, ' <');
      const words = box.content.textContent.split(/\s+/).filter(Boolean).length;
      let t = 'Giới thiệu';
      if (h) {
        box.innerHTML = h[2];
        t = box.content.textContent
          .replace(/^[^\p{L}\p{N}]+/u, '')
          .replace(/^\d+\.\s*/, '')
          .trim();
      }
      return { h: h ? h[1] : '', t, w: words, s: [...c.matchAll(/<h4 id="([^"]+)"/g)].map((m) => m[1]) };
    });
    list.forEach((x, i) => {
      const last = i === list.length - 1,
        book = T[id];
      x.t =
        id === 'PM1'
          ? book[i] || x.t
          : last
            ? 'Quick Review'
            : (book && book[i]) || x.t.replace('Tổng quan ', '');
      if (!x.h) return;
      names[x.h] = x.t;
      const open = b.indexOf(`<h3 id="${x.h}"`),
        close = b.indexOf('</h3>', open);
      b = b.slice(0, b.indexOf('>', open) + 1) + esc(x.t) + b.slice(close);
    });
    D.BODIES[id] = b;
    D.LES[id] = list;
  }
  /* tên mục mà mỗi câu trỏ tới cũng đổi theo */
  D.SETS = SETS.map((set) => ({
    ...set,
    items: set.items.map((q) => ({ ...q, l: q.l.map((x) => (names[x[1]] ? [x[0], x[1], names[x[1]]] : x)) })),
  }));
  return D;
}

window.L3B = {
  S,
  app,
  KEY,
  save,
  res,
  isWrong,
  mday,
  streak,
  merge,
  toast,
  login,
  cloud: cloudOn(),
  syncState,
  syncNow,
  logout,
  // chọn (hoặc đọc lại) thư mục note Obsidian; note đổi thì nạp lại app để dựng lại bài
  vault: async () => {
    const at = (await kv('info'))?.at;
    await pick(true);
    if ((await kv('info'))?.at !== at) location.reload();
  },
  google: () => startGoogle(login().email).catch((e) => toast(e.message)),
  data: { SETS, VIG, NOTES, BODIES },
};
window.mergeIn = (p) => {
  merge(p);
  save();
  app.redraw?.();
};

async function start() {
  await notesReady;
  try {
    const [n, inf] = [await kv('notes'), await kv('info')];
    if (n && inf && inf.ver === VER) applyNotes(n);
  } catch (e) {}
  /* Gọi nhau bằng tên: từ cuối của họ tên trên tài khoản Google. core.js cần CFG và D nên nạp sau */
  window.CFG = { v: 'b', n: (login()?.name || '').trim().split(/\s+/).pop() };
  if (!window.katex) await script('katex', 'vendor/katex.min.js');
  await script('titles');
  window.D = lessons();
  window.D.CAL = await kv('cal').catch(() => null);
  for (const f of FILES) await script(f);
  for (const js of window.D.scn) {
    const el = document.createElement('script');
    el.textContent = js;
    document.body.append(el);
  }
  window.L3start();
  startSync();
  refreshCalendar();
  autoVault().catch(() => {});
  addEventListener('focus', () => autoVault().catch(() => {}));
}
async function refreshCalendar() {
  if (!cloudOn() || !login()) return;
  try {
    const c = await readCalendar();
    if (!c || c.at === (await kv('cal'))?.at) return;
    await put({ cal: c });
    window.applyCal(c);
    app.redraw?.();
  } catch (e) {}
}
export const ready = start();
