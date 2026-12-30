// Bản đồ nhiệt ở Home: mỗi ô là một LM, ô to là nhiều điểm thi, màu là phần đã nắm.
import { $, esc } from './dom.js';
import { LMQ, ordered, stats } from './stats.js';
import { SUB, SUBN } from './state.js';

/* điểm thi mỗi môn, trên tổng 264 */
const PTS = { AA: 46, PC: 46, PM: 86, DER: 33, PERF: 20, ETH: 33 };
const SHORT = { AA: 'AA', PC: 'PC', PM: 'PM', DER: 'DER', PERF: 'PERF', ETH: 'Ethics' };
const NAME = { PM: 'PM Pathway', DER: 'Derivatives & Risk', PERF: 'Performance', ETH: 'Ethics' };

/* chia hình chữ nhật thành các ô tỷ lệ với p, giữ ô gần vuông (squarified treemap) */
function squarify(items, x, y, w, h) {
  const out = [],
    sum = items.reduce((n, i) => n + i.p, 0);
  const a = [...items].sort((m, n) => n.p - m.p).map((i) => ({ i, s: (i.p / sum) * w * h }));
  while (a.length) {
    const side = Math.min(w, h);
    let row = [],
      best = Infinity;
    while (a.length) {
      const t = [...row, a[0]],
        s = t.reduce((n, k) => n + k.s, 0),
        r = Math.max(...t.map((k) => Math.max((side * side * k.s) / (s * s), (s * s) / (side * side * k.s))));
      if (r > best) break;
      best = r;
      row = t;
      a.shift();
    }
    const thick = row.reduce((n, k) => n + k.s, 0) / side;
    let o = 0;
    for (const k of row) {
      const len = k.s / thick;
      out.push(
        w >= h ? { ...k.i, x, y: y + o, w: thick, h: len } : { ...k.i, x: x + o, y, w: len, h: thick },
      );
      o += len;
    }
    if (w >= h) {
      x += thick;
      w -= thick;
    } else {
      y += thick;
      h -= thick;
    }
  }
  return out;
}

const level = (p) => (!p ? 0 : p < 30 ? 1 : p < 45 ? 2 : p < 60 ? 3 : p < 75 ? 4 : 5);
const at = (r, gap = 0) =>
  `left:${(r.x + gap).toFixed(1)}px;top:${(r.y + gap).toFixed(1)}px;width:${(r.w - 2 * gap).toFixed(1)}px;height:${(r.h - 2 * gap).toFixed(1)}px`;

export function drawHeat() {
  const box = $('#heat');
  if (!box) return;
  const W = box.clientWidth,
    H = W < 700 ? 540 : 440;
  if (!W) return;
  const notes = ordered();
  const subjects = SUB.map(([k]) => ({ k, p: PTS[k], L: notes.filter((n) => n.code === k) })).filter(
    (s) => s.L.length,
  );
  box.style.height = H + 'px';
  box.innerHTML = squarify(subjects, 0, 0, W, H)
    .map((s) => {
      const name = s.w < 165 ? SHORT[s.k] : NAME[s.k] || SUBN[s.k];
      const lms = s.L.map((n) => {
        const t = stats(LMQ[n.id] || []);
        return { n, p: s.p / s.L.length, got: t.n ? Math.floor((t.ok / t.n) * 100) : 0 };
      });
      const have = Math.round(lms.reduce((sum, l) => sum + (l.p * l.got) / 100, 0));
      const tiles = squarify(lms, 2, 22, s.w - 4, s.h - 24)
        .map((l) => {
          const label = `${SUBN[s.k]} LM${l.n.lm}, ${l.n.title}, đã nắm ${l.got}%`;
          return `<button class="h${level(l.got)}" data-go="note:${esc(l.n.id)}" style="${at(l, 1)}" aria-label="${esc(label)}" title="${esc(label)}"><b>${l.w < 44 ? '' : 'LM'}${l.n.lm}</b>${
            l.h > 40 && l.w > 38 ? `<i>${l.got ? l.got + '%' : 'mới'}</i>` : ''
          }${l.w > 118 && l.h > 72 ? `<small>${esc(l.n.title)}</small>` : ''}</button>`;
        })
        .join('');
      return `<div class="hsub" style="${at(s)}"><span>${esc(name)} <b>${have}/${s.p}</b></span>${tiles}</div>`;
    })
    .join('');
}

let timer = 0;
addEventListener('resize', () => {
  clearTimeout(timer);
  timer = setTimeout(drawHeat, 120);
});
