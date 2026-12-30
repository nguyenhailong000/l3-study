// Danh sách 4 mock exam.
import { $$, main, page } from '../dom.js';
import { ic } from '../icons.js';
import { render, start } from './exam.js';
import { MOCKS, S, SETS, app, save } from '../state.js';
import { fmt, pct } from '../stats.js';

function scoreOf(i) {
  const s = SETS[i],
    m = S.mock[i];
  let mc = 0,
    mcm = 0,
    es = 0,
    esm = 0,
    ung = 0;
  s.items.forEach((q) => {
    if (q.a) {
      mcm += 3;
      if (m.pick[q.id] === q.a) mc += 3;
    } else {
      esm += q.p;
      if (S.score[q.id] == null) ung++;
      else es += S.score[q.id];
    }
  });
  return { mc, mcm, es, esm, ung };
}

export function mocks() {
  page(`<div class="top">
    <button class="ib" data-go="test" aria-label="Quay lại">${ic('left')}</button>
    <h1 class="grow">Mock exam</h1>
  </div>
  <div class="grid">${MOCKS.map((i) => {
    const s = SETS[i],
      m = S.mock[i];
    let st = 'Chưa làm';
    if (m) {
      if (m.done) {
        const r = scoreOf(i);
        st = `Multiple choice ${r.mc}/${r.mcm} · Essay ${r.es}/${r.esm}${r.ung ? ` (${r.ung} câu chưa chấm)` : ''} · Tổng <b>${pct(r.mc + r.es, r.mcm + r.esm)}</b> · ${fmt(m.sec)}`;
      } else st = `Đang làm dở · ${fmt(m.sec)}`;
    }
    return `<div class="card">
    <h2 style="margin-top:0">${s.name}</h2>
    <div class="sm mut">${s.items.length} câu: ${s.items.filter((q) => !q.a).length} essay, ${s.items.filter((q) => q.a).length} multiple choice</div>
    <p class="sm">${st}</p>
    <div class="row">${m ? `<button class="pri" data-m="open:${i}">${m.done ? 'Xem lại và chấm essay' : 'Làm tiếp'}</button><button data-m="new:${i}">Làm lại từ đầu</button>` : `<button class="pri" data-m="new:${i}">Bắt đầu thi</button>`}</div>
  </div>`;
  }).join('')}</div>
  <p class="sm mut">Trong lúc thi, đáp án bị ẩn cho tới khi nộp bài. Essay tự chấm theo guideline answer.</p>`);
  $$('[data-m]', main).forEach(
    (b) =>
      (b.onclick = () => {
        const [k, i] = b.dataset.m.split(':');
        mockStart(+i, k === 'new');
      }),
  );
}

export function mockStart(i, fresh) {
  const s = SETS[i],
    m = S.mock[i];
  if (fresh || !m) {
    if (m && !confirm('Xóa bài làm của mock này?')) return;
    s.items.forEach((q) => {
      delete S.ans[q.id];
      delete S.txt[q.id];
      delete S.score[q.id];
    });
    S.mock[i] = { sec: 0, done: false, pos: 0, pick: {} };
    save();
  }
  start(s.items, s.name, { mock: i });
  app.sess.i = S.mock[i].pos || 0;
  render();
}
