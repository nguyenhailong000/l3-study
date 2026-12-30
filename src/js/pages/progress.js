// Tab Progress.
import { $$, esc, main, page } from '../dom.js';
import { openD } from '../drawer.js';
import { TOP, tile } from '../icons.js';
import { start } from './exam.js';
import { home } from './home.js';
import { MOCKS, Q, S, SETS, SUB, app, save } from '../state.js';
import {
  LMQ,
  daysLeft,
  isWrong,
  lmOf,
  lmStats,
  noteTitle,
  ordered,
  pct,
  res,
  stats,
  wrongList,
} from '../stats.js';

export function progress() {
  const all = stats(Object.values(Q)),
    L = ordered(),
    ld = L.filter((n) => S.learned[n.id]).length,
    dl = daysLeft();
  const day = (k) => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - k);
    return d;
  };
  const act = [6, 5, 4, 3, 2, 1, 0].map((k) => {
      const a = +day(k),
        z = +day(k - 1);
      return { d: day(k), n: Object.values(S.ans).filter((x) => x.t >= a && x.t < z).length };
    }),
    mx = Math.max(1, ...act.map((x) => x.n));
  const gap = {};
  wrongList().forEach((q) => {
    const l = q.l[0];
    if (l && l[1]) {
      const g = (gap[l[0] + l[1]] = gap[l[0] + l[1]] || { l, n: [] });
      g.n.push(q);
    }
  });
  const gaps = Object.values(gap)
    .sort((a, b) => b.n.length - a.n.length)
    .slice(0, 6);
  const weak = lmStats()
    .filter((x) => x.d > 0 && (x.w || x.ok < x.d))
    .sort((a, b) => a.ok / a.d - b.ok / b.d || b.w - a.w)
    .slice(0, 8);
  const cov = MOCKS.map((i) => {
      const q = SETS[i].items.filter((q) => lmOf(q));
      return {
        i,
        c: q.filter((x) => S.learned[lmOf(x)]).length / q.length,
        done: S.mock[i] && S.mock[i].done,
      };
    }),
    mk = cov.filter((x) => !x.done).sort((a, b) => b.c - a.c)[0];
  page(`<div class="top">
    <h1 class="grow">Progress</h1>${dl != null ? `<span class="chip" style="margin:0">Còn ${dl} ngày</span>` : ''}</div>
  <div class="homeg">
    <div>
<div class="card stat3">
        <div>
          <b>${pct(all.ok, all.d)}</b>Accuracy</div>
        <div>
          <b>${all.d}</b>Answered</div>
        <div>
          <b>${ld}/${L.length}</b>LM learned</div>
      </div>
<div class="card">
        <b>Last 7 days</b>
        <div class="wk" style="margin-top:8px">${act.map((x) => `<div>${x.n || ''}<div class="c"><i style="--v:${Math.max(0.03, x.n / mx)};${x.n ? '' : 'opacity:.25'}"></i></div>${['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][x.d.getDay()]}</div>`).join('')}</div>
      </div>
<div class="card list">
        <div class="li flat" style="cursor:default">
          <b>Accuracy by topic</b>
        </div>${SUB.map(([c, v], i) => {
          const t = stats(SETS[i].items);
          return `<div class="li" data-go="topic:${i}">${tile(...TOP[i])}<div class="grow">
    <b>${v}</b>
    <div class="bar"><i style="--v:${t.d ? t.ok / t.d : 0}"></i>
  </div>
  <div class="sm mut" style="margin-top:4px">${t.d}/${t.n} câu đã làm</div>
  </div><b style="${t.d && t.ok / t.d < 0.6 ? 'color:var(--no)' : ''}">${pct(t.ok, t.d)}</b>
  </div>`;
        }).join('')}</div>
    </div>
<div>
      <div class="card list">
        <div class="li flat" style="cursor:default">
          <div>
            <b>Weakest sections</b>
            <div class="sm mut">Bấm để đọc lại đúng mục đó trong note.</div>
          </div>
        </div>${
          gaps.length
            ? gaps
                .map(
                  (g, k) => `<div class="li flat"><div class="grow" data-gap="${k}"><b>${esc(g.l[2])}</b>
    <div class="sm mut">${esc(noteTitle(g.l[0]))} · ${g.n.length} câu sai</div>
  </div><button data-gq="${k}">Redo</button>
  </div>`,
                )
                .join('')
            : '<div class="li flat" style="cursor:default"><span class="mut">Chưa có câu sai nào. Làm một bài test để thấy phần yếu.</span></div>'
        }</div>
${
  weak.length
    ? `<div class="card list">
    <div class="li flat" style="cursor:default">
      <div>
        <b>Weakest modules</b>
        <div class="sm mut">LM làm dưới 10 câu thì tỷ lệ chưa đáng tin.</div>
      </div>
    </div>${weak
      .map(
        (x) => `<div class="li flat"><div class="grow" data-go="note:${x.id}"><b>${esc(noteTitle(x.id))}</b>
    <div class="sm mut">${x.d} câu đã làm · còn sai ${x.w}</div>
  </div><b style="${x.ok / x.d < 0.6 ? 'color:var(--no)' : ''}">${pct(x.ok, x.d)}</b>${x.w ? `<button data-do="wrong:${x.id}">Redo</button>` : ''}</div>`,
      )
      .join('')}</div>`
    : ''
}
${
  mk
    ? `<div class="card">
    <b>Mock readiness</b>
    <div class="sm mut" style="margin:4px 0 10px">Bạn đã học các LM ứng với ${Math.round(mk.c * 100)}% số câu của ${SETS[mk.i].name}. ${mk.c < 0.8 ? 'Theo mình nên đợi khoảng 80% rồi mới thi, để không phí một đề còn nguyên.' : 'Đủ để thi thử trọn đề có tính giờ.'}</div>
    <div class="bar" style="margin-bottom:14px"><i style="--v:${mk.c}"></i>
  </div><button class="${mk.c < 0.8 ? '' : 'pri'}" data-go="mocks">Open mock exams</button>
  </div>`
    : ''
}</div>
  </div>`);
  $$('[data-gap]', main).forEach((b) => (b.onclick = () => openD(gaps[+b.dataset.gap].l)));
  $$('[data-gq]', main).forEach(
    (b) =>
      (b.onclick = () => {
        const g = gaps[+b.dataset.gq];
        start(g.n, g.l[2], { fresh: true });
      }),
  );
  wire();
}

export function wire() {
  $$('[data-learn]', main).forEach(
    (c) =>
      (c.onchange = () => {
        c.checked ? (S.learned[c.dataset.learn] = Date.now()) : delete S.learned[c.dataset.learn];
        save();
        if (app.cur === 'home') {
          home.still = 1;
          home();
        }
      }),
  );
  $$('[data-do]', main).forEach(
    (b) =>
      (b.onclick = () => {
        const [k, id] = b.dataset.do.split(':');
        const L = (LMQ[id] || []).filter((q) => (k === 'wrong' ? isWrong(q) : res(q) === null));
        start(k === 'new' ? L.slice(0, 20) : L, noteTitle(id), { fresh: true });
      }),
  );
}
