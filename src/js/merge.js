// Gộp tiến độ của hai máy. Hàm thuần, có bài kiểm tra trong tests/merge.test.mjs.
// base là bản chung lần đồng bộ trước: máy nào khác base thì máy đó đã sửa.
// Nhờ vậy việc xóa (bỏ lưu câu, làm lại mock) cũng sang được máy kia. Không có base thì chỉ cộng thêm.
// rd: bài đã đọc, at: đang đọc tới đâu, hl: chỗ tô sáng, ed: bài đã sửa, dn: buổi trong lịch đã xong
const MAPS = ['ans', 'txt', 'score', 'flag', 'learned', 'mock', 'days', 'rd', 'at', 'hl', 'ed', 'dn'];
const FIELDS = [...MAPS, 'exam', 'pace', 'run', 'plan']; // plan: giờ học đã chọn
export const part = (o) =>
  JSON.parse(
    JSON.stringify(Object.fromEntries(FIELDS.map((f) => [f, o[f] ?? (MAPS.includes(f) ? {} : undefined)]))),
  );

/* so sánh không phụ thuộc thứ tự khóa */
export const same = (a, b) => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const k = Object.keys(a);
  return k.length === Object.keys(b).length && k.every((x) => x in b && same(a[x], b[x]));
};
const time = (x) => (x && x.t) || 0;
const later = (x, y) => (time(y) > time(x) ? y : x); // { t: giờ sửa, ... }: sửa sau thì thắng

export function merge3(base, a, b) {
  const theirs = (k) => !!b.ans[k] && (!a.ans[k] || time(b.ans[k]) >= time(a.ans[k])); // câu làm sau thì thắng
  const filled = (x) => x != null && String(x).trim() !== '';
  const follow = (x, y, k) => {
    const [p, q] = theirs(k) ? [y, x] : [x, y];
    return filled(p) ? p : q;
  };
  const both = {
    ans: (x, y, k) => (theirs(k) ? y : x),
    txt: follow,
    score: follow,
    flag: (x, y) => x || y,
    learned: (x, y) => Math.min(x || Infinity, y || Infinity),
    mock: (x, y) => (!x || (y && ((!x.done && y.done) || (x.done === y.done && y.sec > x.sec))) ? y : x),
    days: (x, y) => x || y,
    exam: (x, y) => x || y,
    pace: (x, y) => (y && (x === 2 || (!a.exam && b.exam)) ? y : x), // 2 là số mặc định
    run: (x) => x,
    rd: (x, y) => Math.min(x || Infinity, y || Infinity),
    dn: (x, y) => x || y,
    at: later,
    hl: later,
    ed: later,
    plan: later,
  };
  const pick = (f, o, x, y, k) => (same(x, y) || same(y, o) ? x : same(x, o) ? y : both[f](x, y, k));
  const out = {};
  for (const f of FIELDS) {
    if (!MAPS.includes(f)) {
      out[f] = pick(f, base[f], a[f], b[f]);
      continue;
    }
    const [o, x, y] = [base[f] || {}, a[f] || {}, b[f] || {}];
    out[f] = {};
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) {
      const v = pick(f, o[k], x[k], y[k], k);
      if (v !== undefined) out[f][k] = v;
    }
  }
  return out;
}
