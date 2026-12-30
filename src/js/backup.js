// Gộp tiến độ từ file backup hoặc từ máy khác vào S.
import { merge3, part, same } from './merge.js';
import { S } from './state.js';

/* Ghi kết quả vào S. Phần không đổi giữ nguyên object cũ, vì màn hình làm bài đang dùng nó. */
export function apply(next) {
  let changed = false;
  for (const f in next) {
    const n = next[f];
    if (n && typeof n === 'object' && f !== 'run') {
      const s = (S[f] ??= {});
      for (const k of new Set([...Object.keys(s), ...Object.keys(n)])) {
        if (same(s[k], n[k])) continue;
        changed = true;
        if (n[k] === undefined) delete s[k];
        else s[k] = n[k];
      }
    } else if (!same(S[f], n)) {
      changed = true;
      if (n === undefined) delete S[f];
      else S[f] = n;
    }
  }
  return changed;
}

export function merge(o) {
  const theirs = part(o);
  delete theirs.run; // bài làm dở trong file là của máy khác
  apply(merge3({}, part(S), theirs));
}
