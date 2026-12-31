// Giữ lịch hai chiều với Google Calendar khi app đang mở:
// Google đổi thì app cập nhật (hỏi lại mỗi 30 giây và khi mở lại), lịch học đổi thì ghi sang Google.
import { gcal, login } from './cloud.js';
import { kv, put } from './db.js';
import { app } from './state.js';

const EVERY = 30000;
let sent = '', // buổi học đã gửi lần trước
  busy = false,
  again = false,
  linked = null;

async function run() {
  if (!login() || !navigator.onLine) return;
  if (busy) return (again = true);
  busy = true;
  try {
    const plan = linked && window.L3sessions?.();
    const now = JSON.stringify(plan || null);
    const res = await gcal({
      ...(plan && now !== sent && plan),
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    const first = !linked && res.connected;
    linked = !!res.connected;
    if (linked && plan) sent = now;
    const data = res.data;
    let changed = false;
    if (data && data.at !== (await kv('cal'))?.at) {
      await put({ cal: data });
      changed = true;
    }
    window.L3calendar(linked, changed ? data : null);
    if (changed) app.redraw?.();
    if (first || changed) again = true; // có lịch mới: xếp lại rồi gửi buổi học
  } catch (e) {
    window.L3calendar(linked, null, navigator.onLine ? 'Chưa cập nhật được lịch, sẽ tự thử lại' : '');
  } finally {
    busy = false;
    if (again) {
      again = false;
      soon(1500);
    }
  }
}

let timer;
const soon = (ms = 3000) => {
  clearTimeout(timer);
  timer = setTimeout(run, ms);
};

/* sửa một sự kiện Google rồi lấy lịch mới về. Lỗi thì ném ra cho màn hình hoàn lại */
window.L3gedit = async (edit) => {
  const { data } = await gcal({ edit, tz: Intl.DateTimeFormat().resolvedOptions().timeZone });
  if (!data) throw new Error('Chưa nối Google Calendar');
  await put({ cal: data });
  window.L3calendar(true, data);
  app.redraw?.();
};

export function startCalendar() {
  setInterval(() => document.hidden || run(), EVERY);
  addEventListener('focus', () => soon(300));
  addEventListener('online', () => soon(300));
  document.addEventListener('visibilitychange', () => document.hidden || soon(300));
  // Lịch học đổi (đánh dấu xong, đổi giờ, làm câu hỏi) thì gửi sang Google sau vài giây
  document.addEventListener('click', () => {
    if (linked && JSON.stringify(window.L3sessions?.() || null) !== sent) soon();
  });
  run();
}
