// Tab Home.
import { $, esc, page } from '../dom.js';
import { drawHeat } from '../heatmap.js';
import { ic } from '../icons.js';
import { render, start } from './exam.js';
import { wire } from './progress.js';
import { quick } from './test.js';
import { NB, Q, S, app, save } from '../state.js';
import {
  LMQ,
  daysLeft,
  isWrong,
  monday,
  noteTitle,
  ordered,
  pct,
  res,
  share,
  stats,
  streak,
  weakest,
} from '../stats.js';

export function home() {
  const all = stats(Object.values(Q)),
    L = ordered(),
    wk = monday(),
    left = L.filter((n) => !S.learned[n.id]),
    doneWeek = L.filter((n) => S.learned[n.id] >= wk),
    plan = left.slice(0, Math.max(0, S.pace - doneWeek.length)),
    nx = plan[0] || left[0],
    dl = daysLeft(),
    st = streak();
  const lmRow = (n) => {
    const t = stats(LMQ[n.id] || []);
    return `<div class="li"><input type="checkbox" data-learn="${n.id}" ${S.learned[n.id] ? 'checked' : ''} aria-label="Đã học xong" style="width:22px;height:22px;min-height:0"><div class="grow" data-go="note:${n.id}"><b>${esc(noteTitle(n.id))}</b>
    <div class="sm mut">${t.d}/${t.n} câu đã làm${t.d ? ' · đúng ' + pct(t.ok, t.d) : ''}</div>
  </div>${t.n - t.d ? `<button data-do="new:${n.id}">Practice</button>` : ''}</div>`;
  };
  const w = weakest()[0],
    r = S.run && S.run.ids && S.run.ids.every((i) => Q[i]) ? S.run : null,
    rd = r ? Object.keys(r.test ? r.test.pick : r.shown).length : 0;
  const rec =
    w && w.ok / w.d < 0.7
      ? {
          t: `Phần yếu nhất: ${esc(noteTitle(w.id))}. Bạn đúng ${pct(w.ok, w.d)} trên ${w.d} câu.`,
          b: `<a class="l" data-gow="${w.id}"><b>Go to weak area →</b></a>`,
        }
      : nx
        ? {
            t: `Học tiếp ${esc(noteTitle(nx.id))}, rồi làm câu hỏi của chính LM đó.`,
            b: `<a class="l" data-go="note:${nx.id}"><b>Open note →</b></a>`,
          }
        : {
            t: 'Bạn đã học xong tất cả LM. Giờ là lúc làm mock có tính giờ.',
            b: '<a class="l" data-go="mocks"><b>Open mock exams →</b></a>',
          };
  const hour = new Date().getHours(),
    hello = hour < 12 ? 'buổi sáng' : hour < 18 ? 'buổi chiều' : 'buổi tối',
    read = L.length - left.length;
  const big = (v, sub) => `<div class="ovbig"><b>${v}</b><small>${sub}</small></div>`;
  page(
    `<div class="top">
    <div class="grow">
      <h1>Chào ${hello}</h1>
      <div class="mut sm">CFA Level III, Portfolio Management Pathway</div>
    </div>
    <button class="ib" data-go="search" aria-label="Tìm câu hỏi">${ic('search')}</button><button class="ib ava" data-go="profile" aria-label="Profile">${ic('profile')}</button>
  </div>
<div class="ovstats">
  <div><span>Chuỗi ngày học</span><b>${ic('flame')} ${st}</b></div>
  <div><span>Câu đã làm</span><b>${all.d}<small>/${all.n.toLocaleString('en-US')}</small></b></div>
  <div><span>Làm đúng</span><b>${all.d ? pct(all.ok, all.d) : '0%'}</b></div>
  ${dl != null ? `<div><span>Tới kỳ thi</span><b>${dl}<small> ngày</small></b></div>` : ''}
</div>
${
  r
    ? `<div class="card ovcont" id="cont">${ic(r.test ? 'play' : 'bolt')}<div class="grow"><b>${esc(r.title)}</b><div class="sm mut">${rd}/${r.ids.length} câu đã trả lời</div></div>
    <button class="pri" id="resume">Làm tiếp</button><button class="ib" id="drop" aria-label="Bỏ bài này">${ic('x')}</button></div>`
    : ''
}
${nx ? `<button class="pri ovnext" data-go="note:${nx.id}"><span><small>Học tiếp</small><b>${esc(noteTitle(nx.id))}</b></span>${ic('right')}</button>` : ''}
<div class="ovtop">
  <section class="heatbox" aria-label="Bản đồ tiến độ theo LM">
    <div id="heat"></div>
    <div class="heatkey">
      <span>Chưa học</span>${[0, 1, 2, 3, 4, 5].map((c) => `<i class="h${c}"></i>`).join('')}<span>Đã nắm. Ô to là nhiều điểm, bấm vào để mở bài.</span>
    </div>
  </section>
  <aside class="card list">
    <div class="li flat ovhead"><b class="grow">Tuần này</b><span class="n">${doneWeek.length}/${S.pace} LM</span></div>
    ${plan.length ? plan.map(lmRow).join('') : '<div class="li flat ovhead"><span class="mut">Đủ chỉ tiêu tuần này. Đổi số LM mỗi tuần ở Profile.</span></div>'}${doneWeek.map(lmRow).join('')}
  </aside>
</div>
${
  all.w
    ? `<button class="ovdue" data-go="review">${ic('review')}<span><b>${all.w} câu đang sai cần ôn lại</b><small>Ôn sớm để không quên lại</small></span>${ic('right')}</button>`
    : ''
}
<div class="ovcards">
  <article class="card"><h3>Gợi ý hôm nay</h3><p>${rec.t}</p>${rec.b}</article>
  <article class="card"><h3>Bài giảng</h3>${big(share(read, L.length), `${read}/${L.length} LM đã học`)}<button data-go="${S.lastNote ? 'note:' + S.lastNote : 'notes'}">${S.lastNote && NB[S.lastNote] ? 'Đọc tiếp ' + esc(NB[S.lastNote].code + ' LM' + NB[S.lastNote].lm) : 'Xem bài giảng'}</button></article>
  <article class="card"><h3>Question bank</h3>${big(share(all.d, all.n), `${(all.n - all.d).toLocaleString('en-US')} câu chưa làm`)}<div class="ovbtns"><button id="st20">Test 20 câu</button><button id="in20">Làm nhanh 20 câu</button><button data-go="topics">Chọn môn, LM</button></div></article>
  <article class="card"><h3>Mock exam</h3><p class="mut">4 đề Schweser, có tính giờ.</p><button data-go="mocks">Mở mock</button></article>
</div>`,
    home.still,
  );
  home.still = 0;
  drawHeat();
  $('#st20').onclick = () => quick(true);
  $('#in20').onclick = () => quick(false);
  const g = $('[data-gow]');
  if (g)
    g.onclick = () => {
      const q = LMQ[g.dataset.gow];
      start(
        q
          .filter(isWrong)
          .concat(q.filter((x) => res(x) === null))
          .slice(0, 20),
        noteTitle(g.dataset.gow),
        { fresh: true },
      );
    };
  if (r) {
    $('#resume').onclick = () => {
      app.sess = {
        list: r.ids.map((i) => Q[i]),
        title: r.title,
        i: r.i,
        fresh: r.fresh,
        shown: r.shown,
        redo: r.redo || {},
        sel: {},
        test: r.test,
      };
      render();
    };
    $('#drop').onclick = () => {
      delete S.run;
      save();
      home.still = 1;
      home();
    };
  }
  wire();
}
