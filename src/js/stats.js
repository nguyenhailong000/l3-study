// Tính toán: đúng/sai, tỷ lệ, streak, LM yếu. Không vẽ gì lên màn hình.
import { NB, NOTES, Q, S, SETS, SUB, SUBN } from './state.js';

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
export const wrongList = () => Object.values(Q).filter(isWrong);
export const stats = (items) => {
  let d = 0,
    ok = 0,
    w = 0;
  items.forEach((q) => {
    const r = res(q);
    if (r !== null) {
      d++;
      if (r) ok++;
    }
    if (isWrong(q)) w++;
  });
  return { n: items.length, d, ok, w };
};
export const pct = (a, b) => (b ? Math.round((a / b) * 100) + '%' : '–');
export const noteTitle = (id) => {
  const n = NB[id];
  return n ? `${SUBN[n.code] || 'Ghi chú'}${n.lm ? ' · LM' + n.lm : ''}: ${n.title}` : id;
};
export const lmOf = (q) => (q.l[0] ? q.l[0][0] : null);
export let LMQ = {};
Object.values(Q).forEach((q) => {
  const k = lmOf(q);
  if (k && !SETS[q.si].mock) (LMQ[k] = LMQ[k] || []).push(q);
});
export const ordered = () =>
  NOTES.filter((n) => SUBN[n.code] && n.lm).sort(
    (a, b) => SUB.findIndex((s) => s[0] === a.code) - SUB.findIndex((s) => s[0] === b.code) || a.lm - b.lm,
  );
export const monday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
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

export const share = (a, b) => {
  if (!a || !b) return '0%';
  const p = (a / b) * 100;
  return p < 1 ? '<1%' : Math.round(p) + '%';
};
export const leg = (ok, no, un, n) => `<div>
    <i style="background:#58e08f"></i>Correct<b>${ok} · ${share(ok, n)}</b>
  </div>
  <div>
    <i style="background:#ff8d84"></i>Incorrect<b>${no} · ${share(no, n)}</b>
  </div>
  <div>
    <i style="background:#9fb3d3"></i>Unanswered<b>${un.toLocaleString('en-US')} · ${share(un, n)}</b>
  </div>`;
export const daysLeft = () => {
  if (!S.exam) return null;
  const n = Math.ceil((new Date(S.exam) - new Date()) / 864e5);
  return n >= 0 ? n : null;
};
export const lmStats = () => Object.keys(LMQ).map((id) => ({ id, ...stats(LMQ[id]) }));
export const weakest = () =>
  lmStats()
    .filter((x) => x.d >= 5 && x.ok < x.d)
    .sort((a, b) => a.ok / a.d - b.ok / b.d || b.w - a.w);
export const dur = (m) => (m >= 60 ? ((m / 60) | 0) + 'h ' : '') + (m % 60 || m < 60 ? (m % 60) + 'm' : '');
export const readingLabel = (s, rd) => {
  if ({ 19: 1, 20: 1, 21: 1, 22: 1 }[rd])
    return {
      19: 'Code of Ethics',
      20: 'Guidance for Standards I–VII',
      21: 'Application of the Standards',
      22: 'Asset Manager Code',
    }[rd];
  const q = s.items.find((x) => x.rd === rd),
    n = q && NB[lmOf(q)];
  return n ? `LM${n.lm}. ${n.title}` : 'Reading ' + rd;
};
export function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const mpts = (q) => (q.a ? 3 : q.p);
export const fmt = (s) =>
  `${(s / 3600) | 0}:${String(((s / 60) % 60) | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
