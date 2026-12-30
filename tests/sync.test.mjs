// Vòng đồng bộ trong account.js: lấy đúng hàm round() ra chạy với máy chủ giả
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { merge3, part, same } from '../src/js/merge.js';

const src = readFileSync(new URL('../src/js/account.js', import.meta.url), 'utf8').replace(/\r/g, '');
const body = src.match(/^async function round\(\) \{[\s\S]*?^\}/m)[0];
const ans = (c) => ({ c, t: 1, w: false, cleared: true });

test('máy khác ghi xen vào: không ghi đè, lần sau gộp đủ cả hai', async () => {
  const server = { rev: 1, data: { ans: { a: ans('A') } } };
  const S = { ans: { b: ans('B') } };
  let memo = {};
  let race = true;
  const env = {
    merge3, part, same, S, app: {}, quiet: false, save() {}, redraw() {}, later() {},
    memo: () => memo,
    remember: (o) => (memo = { ...memo, ...o }),
    apply: (next) => Object.assign(S, next),
    readRow: async (col) => (col === 'rev' ? { rev: server.rev } : { data: server.data }),
    writeRow: async (rev, data) => {
      if (race) {
        race = false;
        server.data = { ans: { ...server.data.ans, c: ans('C') } };
        server.rev++;
      }
      if (rev !== server.rev) return false;
      server.data = data;
      server.rev++;
      return true;
    },
  };
  const round = new Function(...Object.keys(env), `${body}\nreturn round;`)(...Object.values(env));
  assert.equal(await round(), false);
  assert.equal(await round(), true);
  assert.deepEqual(Object.keys(server.data.ans).sort(), ['a', 'b', 'c']);
  assert.deepEqual(Object.keys(S.ans).sort(), ['a', 'b', 'c']);
});
