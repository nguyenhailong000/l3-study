// Trang kết quả sau khi nộp bài test.
import { $, $$, esc, main, page } from '../dom.js';
import { TOP, ic, ring, tile } from '../icons.js';
import { render, start } from './exam.js';
import { go } from '../router.js';
import { SUB, app } from '../state.js';
import { fmt, leg } from '../stats.js';

export function resultPage() {
  if (!app.last) return go('test');
  const L = app.last.list,
    T = app.last.test,
    ok = L.filter((q) => T.pick[q.id] === q.a).length,
    un = L.filter((q) => !T.pick[q.id]).length,
    no = L.length - ok - un,
    bad = L.filter((q) => T.pick[q.id] !== q.a);
  const by = SUB.map(([c, v], i) => {
    const x = L.filter((q) => q.si === i);
    return { v, i, n: x.length, ok: x.filter((q) => T.pick[q.id] === q.a).length };
  }).filter((x) => x.n);
  page(`<div class="top">
    <button class="ib" data-go="test" aria-label="Quay lại">${ic('left')}</button>
    <h1 class="grow">Result</h1>
  </div>
  <div class="homeg">
    <div>
      <div class="hero">
        <div class="hh">
          <span class="eyebrow">${esc(app.last.title)}</span><span class="pill">${ic('clock')} ${fmt(T.sec)}</span>
        </div>
        <div class="hb">${ring(ok / L.length, Math.round((ok / L.length) * 100) + '%')}<div class="leg">
            <p>${ok / L.length >= 0.7 ? 'Trên mức 70% mình dùng để coi là nắm chắc.' : 'Dưới 70%. Đọc lại note của các câu sai trước khi làm tiếp.'}</p>${leg(ok, no, un, L.length)}</div>
        </div>
      </div>
<div class="two">
        <button class="go" id="ra">${ic('test')}<span><b>Review answers</b><small>${L.length} questions</small></span></button><button class="go g" id="rw" ${bad.length ? '' : 'disabled'}>${ic('review')}<span><b>Redo mistakes</b><small>${bad.length} questions</small></span></button>
    </div>
  </div>
<div>
    <div class="card">
      <b>Answers</b>
      <div class="nums w" style="margin-top:12px">${L.map((q, k) => `<b data-k="${k}" class="${!T.pick[q.id] ? '' : T.pick[q.id] === q.a ? 'ok' : 'no'}">${k + 1}</b>`).join('')}</div>
    </div>
    <div class="card list">${by
      .map(
        (x) => `<div class="li" data-go="topic:${x.i}">${tile(...TOP[x.i])}<div class="grow">
    <b>${x.v}</b>
    <div class="bar"><i style="--v:${x.ok / x.n}"></i>
  </div>
  </div>
  <span class="n">${x.ok}/${x.n}</span>
  </div>`,
      )
      .join('')}</div>
  </div>
  </div>`);
  const rev = (i) => {
    app.sess = { list: L, title: 'Review answers', i, fresh: true, shown: {}, redo: {}, sel: {}, test: T };
    render();
  };
  $('#ra').onclick = () => rev(0);
  $('#rw').onclick = () => start(bad, 'Redo mistakes', { fresh: true });
  $$('[data-k]', main).forEach((b) => (b.onclick = () => rev(+b.dataset.k)));
}
