// Sổ câu sai và câu đã lưu.
import { $, $$, esc, main, page } from '../dom.js';
import { ic } from '../icons.js';
import { render, start } from './exam.js';
import { go } from '../router.js';
import { Q, S, SETS, app } from '../state.js';
import { lmOf, noteTitle, shuffle, wrongList } from '../stats.js';

export function listTable(L) {
  return `<table class="st">${L.map((q) => `<tr data-q="${q.id}"><td style="width:26%" class="sm mut">${esc(SETS[q.si].name)} · #${q.j + 1}</td><td class="sm"><a class="l">${esc(q.s.slice(0, 230))}…</a></td></tr>`).join('')}</table>`;
}

export function wireList(L, title, opt) {
  $$('[data-q]', main).forEach(
    (r) =>
      (r.onclick = () => {
        start(L, title, opt);
        app.sess.i = L.findIndex((q) => q.id === r.dataset.q);
        render();
      }),
  );
}

export function review(kind) {
  const L =
    kind === 'flag'
      ? Object.keys(S.flag)
          .map((i) => Q[i])
          .filter(Boolean)
      : wrongList();
  const by = {};
  L.forEach((q) => (by[lmOf(q)] = by[lmOf(q)] || []).push(q));
  page(`<div class="top">
    <button class="ib" data-go="home" aria-label="Quay lại">${ic('left')}</button>
    <h1 class="grow">Review</h1>
  </div>
  <div class="seg"><button id="tw" class="${kind === 'flag' ? '' : 'on'}">Mistakes (${wrongList().length})</button><button id="tf" class="${kind === 'flag' ? 'on' : ''}">Saved (${Object.keys(S.flag).length})</button>
  </div>
${
  L.length
    ? `<div class="row" style="margin-bottom:14px">
    <button class="pri" id="redo">Làm lại cả ${L.length} câu</button><button id="redor">Làm lại, trộn ngẫu nhiên</button>
  </div>${Object.entries(by)
    .sort((a, b) => b[1].length - a[1].length)
    .map(
      ([id, qs]) => `<div class="card" style="margin-bottom:12px">
    <div class="row">
      <b class="grow">${esc(noteTitle(id))} · ${qs.length} câu</b><button data-go="note:${id}">Mở note</button>
  </div>${listTable(qs)}</div>`,
    )
    .join('')}`
    : '<div class="card">Chưa có câu nào.</div>'
}`);
  $('#tw').onclick = () => go('review');
  $('#tf').onclick = () => go('review:flag');
  if (!L.length) return;
  $('#redo').onclick = () => start(L, 'Ôn lại', { fresh: true });
  $('#redor').onclick = () => start(shuffle(L.slice()), 'Ôn lại', { fresh: true });
  wireList(L, 'Ôn lại', { fresh: true });
}
