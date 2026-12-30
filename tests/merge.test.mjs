// Gộp tiến độ sai là mất tiến độ, nên phần này có bài kiểm tra. Chạy: npm test
import assert from 'node:assert/strict';
import test from 'node:test';
import { merge3, part, same } from '../src/js/merge.js';

const ans = (c, t, more) => ({ c, t, w: false, cleared: true, ...more });
const m = (base, a, b) => merge3(part(base), part(a), part(b));

test('câu làm trên hai máy được cộng lại', () => {
  const r = m({}, { ans: { q1: ans('A', 1) } }, { ans: { q2: ans('B', 2) } });
  assert.deepEqual(Object.keys(r.ans).sort(), ['q1', 'q2']);
});
test('cùng một câu: lần làm sau thắng, dù nằm ở máy nào', () => {
  const x = { ans: { q: ans('A', 5) } };
  const y = { ans: { q: ans('B', 9) } };
  assert.equal(m({}, x, y).ans.q.c, 'B');
  assert.equal(m({}, y, x).ans.q.c, 'B');
});
test('bỏ lưu câu và bỏ đánh dấu LM sang được máy kia', () => {
  const base = { flag: { q: 1 }, learned: { AA1: 5 } };
  const r = m(base, { flag: {}, learned: {} }, base);
  assert.deepEqual([r.flag, r.learned], [{}, {}]);
});
test('làm lại mock xóa đáp án cũ của mock, câu khác vẫn còn', () => {
  const base = {
    ans: { m1: ans('A', 1), q: ans('B', 1) },
    mock: { 6: { done: true, sec: 900, pick: { m1: 'A' } } },
  };
  const mine = { ans: { q: ans('B', 1) }, mock: { 6: { done: false, sec: 0, pick: {} } } };
  const r = m(base, mine, { ...base, ans: { ...base.ans, z: ans('C', 3) } });
  assert.deepEqual(Object.keys(r.ans).sort(), ['q', 'z']);
  assert.equal(r.mock[6].done, false);
});
test('một máy xóa, máy kia vừa sửa: giữ bản vừa sửa', () => {
  const base = { ans: { q: ans('A', 1) } };
  assert.equal(m(base, { ans: {} }, { ans: { q: ans('C', 7) } }).ans.q.c, 'C');
});
test('bài essay không bị thay bằng ô trống', () => {
  const r = m({}, { txt: { q: 'bài viết' } }, { txt: { q: ' ' }, ans: { q: ans(undefined, 9) } });
  assert.equal(r.txt.q, 'bài viết');
});
test('máy mới đăng nhập không ghi đè kế hoạch học bằng số mặc định', () => {
  const r = m({}, { pace: 2, exam: '' }, { pace: 3, exam: '2027-08-20' });
  assert.deepEqual([r.pace, r.exam], [3, '2027-08-20']);
});
test('thứ tự khóa khác nhau vẫn là giống nhau', () => {
  assert.ok(same({ a: 1, b: { c: 2, d: 3 } }, { b: { d: 3, c: 2 }, a: 1 }));
});
test('ngẫu nhiên 3.000 lượt: hai máy luôn hội tụ, không mất câu nào', () => {
  let seed = 11;
  const rnd = (n) => (seed = (seed * 16807) % 2147483647) % n;
  let cloud = part({});
  const dev = [0, 1, 2].map(() => ({ s: part({}), base: part({}) }));
  const seen = new Set();
  let t = 0;
  const sync = (d) => {
    const next = merge3(d.base, d.s, cloud);
    cloud = part(next);
    d.s = part(next);
    d.base = part(next);
  };
  for (let i = 0; i < 3000; i++) {
    const d = dev[rnd(3)];
    const k = 'q' + rnd(40);
    if (rnd(4)) {
      d.s.ans[k] = ans('ABC'[rnd(3)], ++t);
      seen.add(k);
    } else sync(d);
  }
  dev.forEach(sync);
  dev.forEach(sync);
  dev.forEach((d) => assert.ok(same(d.s, cloud)));
  assert.equal(Object.keys(cloud.ans).length, seen.size);
});
test('bài đã đọc và buổi đã xong trên hai máy được cộng lại', () => {
  const r = m({}, { rd: { 'AA1:0': 5 }, dn: { a: 1 } }, { rd: { 'AA1:0': 3, 'AA1:1': 9 }, dn: { b: 2 } });
  assert.deepEqual(r.rd, { 'AA1:0': 3, 'AA1:1': 9 });
  assert.deepEqual(r.dn, { a: 1, b: 2 });
});
test('tô sáng, bài đã sửa, vị trí đọc, giờ học: sửa sau thì thắng', () => {
  const at = (t, v) => ({ hl: { k: { t, v } }, ed: { k: { t, v } }, at: { AA1: { t, v } }, plan: { t, v } });
  for (const [a, b] of [
    [at(1, 'cũ'), at(2, 'mới')],
    [at(2, 'mới'), at(1, 'cũ')],
  ]) {
    const r = m({}, a, b);
    assert.deepEqual([r.hl.k.v, r.ed.k.v, r.at.AA1.v, r.plan.v], ['mới', 'mới', 'mới', 'mới']);
  }
});
test('tiến độ cũ chưa có các mục mới vẫn gộp được', () => {
  const r = m({ ans: {} }, { ans: { q: ans('A', 1) } }, { rd: { x: 1 } });
  assert.equal(r.ans.q.c, 'A');
  assert.equal(r.rd.x, 1);
  assert.equal(r.plan, undefined);
});
