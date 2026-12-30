// Tab Home.
import { $, esc, page } from '../dom.js';
import { drawHeat } from '../heatmap.js';
import { ic, ring, tile } from '../icons.js';
import { render, start } from './exam.js';
import { wire } from './progress.js';
import { quick } from './test.js';
import { NB, Q, S, app, save } from '../state.js';
import {
  LMQ,
  daysLeft,
  isWrong,
  leg,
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
  page(
    `<div class="top">
    <div class="grow">
      <h1>CFA® Level III</h1>
      <div class="mut sm">${dl != null ? `Còn <b>${dl}</b> ngày tới kỳ thi` : 'Portfolio Management Pathway'}</div>
    </div>
    <button class="ib" data-go="search" aria-label="Tìm câu hỏi">${ic('search')}</button><button class="ib ava" data-go="profile" aria-label="Profile">${ic('profile')}</button>
  </div>
<section class="heatbox" aria-label="Bản đồ tiến độ theo LM">
  <div id="heat"></div>
  <div class="heatkey">
    <span>Chưa học</span>${[0, 1, 2, 3, 4, 5].map((c) => `<i class="h${c}"></i>`).join('')}<span>Đã nắm. Ô to là nhiều điểm, bấm vào để mở bài.</span>
  </div>
</section>
<div class="homeg">
    <div>
      <div class="hero">
        <div class="hh">
          <span class="eyebrow">Curriculum progress</span><span class="pill">${ic('flame')} ${st} ${st === 1 ? 'day' : 'days'}</span>
        </div>
        <div class="hb">${ring(all.d / all.n, share(all.d, all.n))}<div class="leg">
            <p>
              <b>${all.d}</b> questions answered of <b>${all.n.toLocaleString('en-US')}</b>
            </p>${leg(all.ok, all.d - all.ok, all.n - all.d, all.n)}</div>
        </div>
      </div>
${
  r
    ? `<div class="card rec" id="cont" style="align-items:center">${tile(r.test ? 'play' : 'bolt', '20,84,196')}<div class="grow">
      <div class="eyebrow">Continue</div>
      <b>${esc(r.title)}</b>
      <div class="sm mut">${rd}/${r.ids.length} câu đã trả lời</div>
    </div>
    <button class="pri" id="resume">Resume</button><button class="ib" id="drop" aria-label="Bỏ bài này">${ic('x')}</button>
  </div>`
    : ''
}
<div class="two">
        <button class="go" id="st20">${ic('play')}<span><b>Start test</b><small>20 questions</small></span></button><button class="go g" id="in20">${ic('bolt')}<span><b>Instant test</b><small>20 questions</small></span></button>
      </div>
<div class="two">
        <div class="card sq" data-go="mocks">${tile('clock', '34,136,74')}<div>
            <b>Mock exam</b><span class="mut">4 đề Schweser, có tính giờ</span>
          </div>
        </div>
        <div class="card sq" data-go="topics">${tile('topics', '47,111,214')}<div>
            <b>By topic</b><span class="mut">6 topics, 36 LM</span>
          </div>
        </div>
<div class="card sq" data-go="review">${tile('review', '214,59,59')}<div>
            <b>Review mistakes</b><span class="mut">${all.w ? all.w + ' câu cần sửa' : 'Chưa có câu sai'}</span>
          </div>
        </div><div class="card sq" data-go="${S.lastNote ? 'note:' + S.lastNote : 'notes'}">${tile('notes', '124,77,204')}<div>
          <b>My notes</b><span class="mut">${S.lastNote && NB[S.lastNote] ? 'Đọc tiếp ' + esc(NB[S.lastNote].code + ' LM' + NB[S.lastNote].lm) : '36 note từ Obsidian'}</span>
        </div>
      </div>
    </div>
  </div>
<div>
    <div class="card rec">${tile('play', '47,111,214')}<div class="grow">
        <div class="eyebrow">Recommended today</div>
        <div style="margin:3px 0 6px;line-height:1.45">${rec.t}</div>${rec.b}</div>
    </div>
<div class="card list">
      <div class="li flat" style="cursor:default">
        <b class="grow">This week</b><span class="n">${doneWeek.length}/${S.pace} LM</span>
      </div>${plan.length ? plan.map(lmRow).join('') : '<div class="li flat" style="cursor:default"><span class="mut">Đủ chỉ tiêu tuần này. Đổi số LM mỗi tuần ở Profile.</span></div>'}${doneWeek.map(lmRow).join('')}</div>
  </div>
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
