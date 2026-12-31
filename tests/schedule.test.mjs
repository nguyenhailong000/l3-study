// Bộ xếp lịch trong ui/lich.js (script thường): chạy phần tính toán với dữ liệu nhỏ tự đặt
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const src = readFileSync(new URL('../src/ui/lich.js', import.meta.url), 'utf8');
const logic = src.slice(0, src.indexOf('let PLC'));
const lm = { id: 'AA1', s: 0, n: 1, p: 9, ok: 0, no: 0, t: 'LM' };
const env = {
  LM: [lm], ML: { AA1: lm }, SUB: [{ k: 'AA' }], LS: () => [{ t: 'a' }, { t: 'b' }], key: (id, i) => `${id}:${i}`,
  RD: new Set(), QL: { AA1: [[{}, {}], [{}]] }, rmin: () => 20, rdn: () => 0, WRONG: [], DUE: () => 0,
};
const { P, build } = new Function(...Object.keys(env), `${logic}\nreturn { P, build };`)(...Object.values(env));

test('mỗi bài được xếp đọc đúng một lần, trước ngày thi, không quá số phút mỗi ngày (dư tối đa 6 phút)', () => {
  Object.assign(P, { today: '2027-01-04', now: 420, exam: '2027-08-12' });
  const { out } = build();
  const read = [];
  for (const [d, o] of Object.entries(out)) {
    assert(d >= P.today && d < P.exam, d);
    for (const t of o.items) if (t.k === 'read') for (const x of t.L || [t]) read.push(x.i);
    if (o.items.every((t) => t.k !== 'mock')) assert(o.m <= 66, `${d}: ${o.m} phút`);
  }
  assert.deepEqual(read.sort(), [0, 1]);
});

test('việc cả ngày không chặn giờ học, đánh dấu và sự kiện tự thêm được tính đúng', () => {
  const Q = new Function(...Object.keys(env), `${logic}\nreturn { P, setEv, mix };`)(...Object.values(env));
  Object.assign(Q.P, { today: '2027-01-04', exam: '2027-01-31', my: [{ id: 'my1', t: 'Lớp ở nhà', d: '2027-01-05', a: '19:00', b: '21:00', wk: 1, free: 1 }] });
  Q.setEv([{ id: 'w', t: 'Tuần chuẩn bị', d: '2027-01-04', all: 1, a: '00:00', b: '24:00', free: false }, { id: 'h', t: 'Học online', d: '2027-01-04', a: '19:00', b: '21:00', free: false }]);
  assert.deepEqual(Q.P.ev.map((e) => e.free), [true, false, true, true, true, true]);
  Q.P.ov = { 'Học online': 1, 'Tuần chuẩn bị': 0 };
  Q.mix();
  assert.deepEqual(Q.P.ev.slice(0, 2).map((e) => e.free), [false, true]);
});

test('buổi dài được chia quanh việc bận, khung giờ riêng từng thứ, ngoại lệ của sự kiện lặp', () => {
  const Q = new Function(...Object.keys(env), `${logic}\nreturn { P, setEv, place };`)(...Object.values(env));
  Object.assign(Q.P, { today: '2027-01-04', now: 0, exam: '2027-01-31', wd: Array.from({ length: 7 }, (_, i) => (i > 4 ? ['s', 't', 'c', 'o'] : ['o'])),
    my: [{ id: 'my1', t: 'Họp', d: '2027-01-09', a: '11:00', b: '14:00', wk: 1, free: 0, x: { '2027-01-16': 0 } }] });
  Q.setEv([]);
  const sat = Q.place('2027-01-09', 600);
  assert.equal(sat.bl.length, 2);
  assert.equal(sat.bl.reduce((t, x) => t + x[1], 0), 600);
  for (const [s, m] of sat.bl) assert(s + m <= 645 || s >= 855, `${s}+${m}`);
  assert(Q.place('2027-01-05', 60).s >= 1080);
  assert.deepEqual(Q.P.ev.map((e) => e.d), ['2027-01-09', '2027-01-23', '2027-01-30']);
});
