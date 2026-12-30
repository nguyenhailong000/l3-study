// Tính toán: đúng/sai, tỷ lệ, streak, Không vẽ gì lên màn hình.
import { S } from './state.js';

export const res = (q) => {
  const a = S.ans[q.id];
  if (q.a) return a && a.c ? a.c === q.a : null;
  const sc = S.score[q.id];
  return sc == null ? null : sc >= q.p * 0.7;
};
export const isWrong = (q) => {
  const a = S.ans[q.id];
  return res(q) === false || !!(a && a.w && !a.cleared);
};
const dkey = (t) => {
  const d = new Date(t);
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
};
export const mday = () => {
  (S.days = S.days || {})[dkey(Date.now())] = 1;
};
export function streak() {
  const D = { ...(S.days || {}) };
  Object.values(S.ans).forEach((x) => {
    if (x.t) D[dkey(x.t)] = 1;
  });
  const d = new Date();
  if (!D[dkey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (D[dkey(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
