// Trang đọc note.
import { $, $$, esc, main } from '../dom.js';
import { fill } from '../figures.js';
import { ic } from '../icons.js';
import { start } from './exam.js';
import { wire } from './progress.js';
import { go } from '../router.js';
import { NB, NOTES, S, SUB, SUBN, save } from '../state.js';
import { LMQ } from '../stats.js';

export function notesPage(id) {
  if (!id || !NB[id]) id = S.lastNote && NB[S.lastNote] ? S.lastNote : 'AA1';
  S.lastNote = id;
  save();
  const n = NB[id],
    code = n.code;
  const codes = [...SUB];
  if (NOTES.some((x) => !SUBN[x.code])) codes.push(['OTHER', 'Ghi chú khác']);
  const list = NOTES.filter((x) => x.code === code).sort(
    (a, b) => a.lm - b.lm || a.title.localeCompare(b.title),
  );
  const rel = LMQ[id] || [];
  main.innerHTML = `<div class="npage">
    <aside class="nside">
      <select id="sub">${codes.map(([c, v]) => `<option value="${c}" ${c === code ? 'selected' : ''}>${v}</option>`).join('')}</select><button id="nmore" style="width:100%;margin-bottom:8px">Danh sách LM và mục lục</button>${list.map((x) => `<a data-go="note:${x.id}" class="${x.id === id ? 'on' : ''}">${S.learned[x.id] ? '✓ ' : ''}${x.lm ? 'LM' + x.lm + '. ' : ''}${esc(x.title)}</a>${x.id === id ? '<div id="toc"></div>' : ''}`).join('')}</aside>
<div class="nbody in">
      <div class="row" id="nh"><button class="ib" data-go="topic:${Math.max(
        0,
        SUB.findIndex((x) => x[0] === code),
      )}" aria-label="Quay lại topic">${ic('left')}</button>
      <h1 class="grow" style="margin:0">${n.lm ? 'LM' + n.lm + '. ' : ''}${esc(n.title)}</h1>
      <label class="sm"><input type="checkbox" data-learn="${id}" ${S.learned[id] ? 'checked' : ''}> Đã học xong</label>${rel.length ? `<button class="pri" id="pr">Luyện ${rel.length} câu của LM này</button>` : ''}</div>
    <div id="nb"></div>
  </div>
  </div>`;
  $('#nmore').onclick = () => main.querySelector('.nside').classList.toggle('open');
  $('#sub').onchange = (e) => {
    const f = NOTES.filter((x) => x.code === e.target.value).sort((a, b) => a.lm - b.lm)[0];
    if (f) go('note:' + f.id);
  };
  const upTo = fill($('#nb'), id);
  const hs = [...$$('#nb h3[id]')];
  $('#toc').innerHTML = hs.map((h, k) => `<a class="toc" data-h="${k}">${esc(h.textContent)}</a>`).join('');
  $$('[data-h]', main).forEach(
    (a) =>
      (a.onclick = () => {
        main.querySelector('.nside').classList.remove('open');
        upTo(hs[+a.dataset.h]);
        // Nhảy thẳng rồi cho hiện dần: cuộn dài từ từ thì dễ dừng lệch mục khi note còn đang dàn trang
        $$('.in', main).forEach((x) => x.classList.remove('in')); // chuyển động mở trang làm lệch chỗ đo
        hs[+a.dataset.h].scrollIntoView();
        $('#nb').animate([{ opacity: 0 }, {}], { duration: 220, easing: 'ease-out' });
      }),
  );
  if ($('#pr')) $('#pr').onclick = () => start(rel, 'Luyện theo note: ' + n.title, { fresh: true });
  wire();
}
