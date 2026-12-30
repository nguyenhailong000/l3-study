// Dữ liệu và trạng thái chung: bộ câu hỏi, note, tiến độ (S) và màn hình đang mở (app).
// Không đổi KEY và id câu hỏi: tiến độ đã lưu trên máy dựa vào hai thứ này.
import { kv } from './db.js';

/* màn hình đang mở, phiên làm bài, đồng hồ, kết quả gần nhất */
export const app = { cur: 'home', sess: null, timer: null, last: null, notes: false, saved: null };
export const { SETS, VIG, NOTES, VER } = window.DATA;
export const BODIES = window.DATA.BODIES || {};
export const PHONE = !!window.PHONE;
export const KEY = 'cfa3app-v1';
export const SUB = [
  ['AA', 'Asset Allocation'],
  ['PC', 'Portfolio Construction'],
  ['PM', 'Portfolio Management Pathway'],
  ['DER', 'Derivatives & Risk Management'],
  ['PERF', 'Performance Measurement'],
  ['ETH', 'Ethical and Professional Standards'],
];
export const SUBN = Object.fromEntries(SUB);
export const Q = {};
SETS.forEach((s, i) =>
  s.items.forEach((q, j) => {
    q.si = i;
    q.j = j;
    Q[q.id] = q;
  }),
);
export const S = {
  ans: {},
  flag: {},
  txt: {},
  score: {},
  mock: {},
  note: {},
  dark: false,
  learned: {},
  pace: 2,
  exam: '',
  fs: 17,
  days: {},
};
try {
  Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}'));
} catch (e) {}
let storeOK = true;
export const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    if (app.saved) app.saved(); // account.js nghe để gửi tiến độ lên mạng
    return true;
  } catch (e) {
    if (storeOK) {
      storeOK = false;
      alert('Trình duyệt không cho lưu tiến độ. Hãy mở file bằng Chrome hoặc Edge.');
    }
    return false;
  }
};
export const NB = {};
NOTES.forEach((n) => (NB[n.id] = n));
/* thêm hoặc thay một note */
export function setNote({ id, code, lm, title }, html) {
  const n = { id, code, lm, title };
  const i = NOTES.findIndex((x) => x.id === id);
  if (i < 0) NOTES.push(n);
  else NOTES[i] = n;
  NB[id] = n;
  BODIES[id] = html;
}
export const MOCKS = SETS.map((s, i) => i).filter((i) => SETS[i].mock);

/* Nội dung note được đọc sau khi Home hiện ra. Chỗ nào cần note thì chờ notesReady. */
export const notesReady = window.DATA.BODIES
  ? Promise.resolve()
  : new Promise((ok) => requestAnimationFrame(() => setTimeout(ok)))
      .then(() => kv('bodies'))
      .then((b) => Object.assign(BODIES, b))
      .catch(() => {});
notesReady.then(() => (app.notes = true));
