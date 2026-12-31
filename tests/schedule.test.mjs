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

test('bận hay rảnh theo đúng sự kiện đặt, kể cả việc cả ngày', () => {
  const Q = new Function(...Object.keys(env), `${logic}\nreturn { P, setEv, place };`)(...Object.values(env));
  Object.assign(Q.P, { today: '2027-01-04', now: 0, exam: '2027-01-31' });
  const day = (d, free) => ({ id: d, t: 'x', d, all: 1, a: '00:00', b: '24:00', free });
  Q.setEv([day('2027-01-05', false), day('2027-01-06', true)]);
  assert.equal(Q.place('2027-01-05', 60), null);
  assert.equal(Q.place('2027-01-06', 60).m, 60);
});

test('buổi dài được chia quanh việc bận, khung giờ riêng từng thứ, ngoại lệ của sự kiện lặp', () => {
  const Q = new Function(...Object.keys(env), `${logic}\nreturn { P, setEv, place };`)(...Object.values(env));
  Object.assign(Q.P, { today: '2027-01-04', now: 0, exam: '2027-01-31', wd: Array.from({ length: 7 }, (_, i) => (i > 4 ? ['s', 't', 'c', 'o'] : ['o'])),
    my: [{ id: 'my1', t: 'CFA', d: '2027-01-23', a: '11:00', b: '14:00', wk: 1, free: 0, x: { '2027-01-30': 0 } }] });
  Q.setEv([{ id: 'b', t: 'Họp', d: '2027-01-09', a: '11:00', b: '14:00', free: false }]);
  const sat = Q.place('2027-01-09', 600);
  assert.equal(sat.bl.length, 2);
  assert.equal(sat.bl.reduce((t, x) => t + x[1], 0), 600);
  for (const [s, m] of sat.bl) assert(s + m <= 645 || s >= 855, `${s}+${m}`);
  assert(Q.place('2027-01-05', 60).s >= 1080);
  assert.deepEqual(Q.P.ev.map((e) => e.d), ['2027-01-09', '2027-01-23']);
});

test('buổi học không bao giờ đè lên sự kiện Bận, kể cả khi người dùng kéo vào đó', () => {
  const Q = new Function(...Object.keys(env), `${logic}\nreturn { P, setEv, place };`)(...Object.values(env));
  Object.assign(Q.P, { today: '2027-01-04', now: 0, exam: '2027-01-31', wd: null, win: ['s', 'c', 'o'] });
  const d = '2027-01-05',
    t = (v) => `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`,
    ev = (a, b, free) => ({ id: `${a}`, t: 'x', d, a: t(a), b: t(b), free });
  const busy = [[480, 600], [720, 780], [1140, 1260]];
  Q.setEv([...busy.map(([a, b]) => ev(a, b, false)), ev(600, 700, true)]);
  for (let m = 30; m <= 600; m += 30)
    for (const at of [undefined, 480, 750, 1200]) {
      const p = Q.place(d, m, at);
      for (const [s, len] of p ? p.bl || [[p.s, p.m]] : [])
        for (const [a, b] of busy) assert.ok(s + len <= a || s >= b, `${m} phút lúc ${t(s)} đè lên ${t(a)}`);
    }
});

test('buổi CFA tự thêm được giao bài đúng giờ đó, đè lên việc Bận thì không tính', () => {
  const Q = new Function(...Object.keys(env), `${logic}\nreturn { P, setEv, place, cap };`)(...Object.values(env));
  Object.assign(Q.P, { today: '2027-01-04', now: 0, exam: '2027-01-31', min: [0, 0, 0, 0, 0, 0, 0] });
  Q.P.my = [{ id: 'my1', t: 'CFA', d: '2027-01-05', a: '14:00', b: '16:00' }];
  Q.setEv([]);
  assert.equal(Q.cap('2027-01-05'), 120);
  assert.deepEqual(Q.place('2027-01-05', 120).bl, [[840, 120]]);
  Q.setEv([{ id: 'b', t: 'họp', d: '2027-01-05', a: '15:00', b: '15:30', free: false }]);
  assert.equal(Q.cap('2027-01-05'), 0);
  Q.setEv([{ id: 'c', t: 'CFA Level 3 | Trustville', d: '2027-01-05', a: '19:00', b: '21:30', free: false }]);
  assert.equal(Q.cap('2027-01-05'), 0);
});
