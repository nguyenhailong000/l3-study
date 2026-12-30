// Gộp tiến độ từ file backup hoặc từ máy khác.
import { S } from './state.js';

export function merge(o) {
  const T = (x) => (x && x.t) || 0;
  for (const k in o.ans)
    if (!S.ans[k] || T(o.ans[k]) >= T(S.ans[k])) {
      S.ans[k] = o.ans[k];
      if (o.txt && k in o.txt) S.txt[k] = o.txt[k];
      if (o.score && k in o.score) S.score[k] = o.score[k];
    }
  for (const k in o.txt || {}) if (!(S.txt[k] || '').trim()) S.txt[k] = o.txt[k];
  for (const k in o.score || {}) if (S.score[k] == null) S.score[k] = o.score[k];
  Object.assign(S.flag, o.flag || {});
  for (const k in o.learned || {}) S.learned[k] = Math.min(S.learned[k] || 1 / 0, o.learned[k]);
  for (const k in o.mock || {}) {
    const a = S.mock[k],
      b = o.mock[k];
    if (!a || (!a.done && b.done) || (a.done === b.done && b.sec > a.sec)) S.mock[k] = b;
  }
  if (o.exam && !S.exam) {
    S.exam = o.exam;
    S.pace = o.pace || S.pace;
  }
  Object.assign((S.days = S.days || {}), o.days || {});
}
