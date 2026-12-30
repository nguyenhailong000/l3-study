// Tab Topics và trang của từng topic.
import { $, $$, esc, main, page, toast } from '../dom.js';
import { I, TOP, ic, tile } from '../icons.js';
import { start } from './exam.js';
import { wire } from './progress.js';
import { NOTES, S, SETS, SUB } from '../state.js';
import { LMQ, isWrong, ordered, pct, readingLabel, res, shuffle, stats } from '../stats.js';

export function topics() {
  page(`<div class="top">
    <h1 class="grow">Topics</h1>
    <button class="ib" data-go="search" aria-label="Tìm câu hỏi">${ic('search')}</button>
  </div>
  <div class="card list">${SUB.map(([c, v], i) => {
    const t = stats(SETS[i].items),
      lm = ordered().filter((n) => n.code === c),
      ld = lm.filter((n) => S.learned[n.id]).length;
    return `<div class="li" data-go="topic:${i}">${tile(...TOP[i])}<div class="grow">
    <b>${i + 1}. ${v}</b>
    <div class="sm mut desc">${TOP[i][2]}</div>
    <div class="bar"><i style="--v:${t.d / t.n}"></i>
  </div>
  <div class="sm mut" style="margin-top:4px">${ld}/${lm.length} LM đã học${t.d ? ' · đúng ' + pct(t.ok, t.d) : ''}</div>
  </div>
  <span class="n">${ic('bank')} ${t.n}</span><svg class="ic chev" viewBox="0 0 24 24">${I.right}</svg>
  </div>`;
  }).join('')}</div>`);
}

export function bank(i) {
  const s = SETS[i],
    seg = bank.seg || 'q';
  const rds = [...new Set(s.items.map((q) => q.rd))].sort(
    (a, b) => parseFloat(a.replace('P', '')) - parseFloat(b.replace('P', '')),
  );
  const chev = `<svg class="ic chev" viewBox="0 0 24 24">${I.right}</svg>`;
  page(`<div class="top">
    <button class="ib" data-go="topics" aria-label="Quay lại">${ic('left')}</button>
    <h1 class="grow" style="font-size:1.35em">${SUB[i][1]}</h1>
  </div>
  <div class="seg">
    <button data-sg="q">Questions</button><button data-sg="n">Notes</button>
  </div>
<div id="sq">
    <div class="card" style="margin-bottom:14px">
      <div class="row">
        <select id="fl" aria-label="Lọc"><option value="all">Tất cả câu</option><option value="new">Chưa làm</option><option value="wrong">Đang sai</option><option value="flag">Đã lưu</option></select><label>Số câu <input id="num" type="number" min="1" placeholder="tất cả" style="width:92px"></label><label><input type="checkbox" id="rnd" style="min-height:0"> Trộn</label><button class="pri" data-rd="">Practice cả topic</button>
      </div>
    </div>
<div class="card list">${rds
    .map((r) => {
      const t = stats(s.items.filter((q) => q.rd === r));
      return `<div class="li flat" data-rd="${r}"><div class="grow">
    <b>${esc(readingLabel(s, r))}</b>
    <div class="bar"><i style="--v:${t.d / t.n}"></i>
  </div>
  <div class="sm mut" style="margin-top:4px">${t.d}/${t.n} câu đã làm${t.d ? ' · đúng ' + pct(t.ok, t.d) : ''}</div>
  </div>${chev}</div>`;
    })
    .join('')}</div>
  </div>
<div id="sn">
    <div class="card list">${NOTES.filter((n) => n.code === SUB[i][0])
      .sort((a, b) => a.lm - b.lm)
      .map(
        (
          n,
        ) => `<div class="li flat"><input type="checkbox" data-learn="${n.id}" ${S.learned[n.id] ? 'checked' : ''} aria-label="Đã học xong" style="width:22px;height:22px;min-height:0"><div class="grow" data-go="note:${n.id}"><b>${n.lm ? 'LM' + n.lm + '. ' : ''}${esc(n.title)}</b>
    <div class="sm mut">${(LMQ[n.id] || []).length} câu hỏi${S.learned[n.id] ? ' · đã học xong' : ''}</div>
  </div>${chev}</div>`,
      )
      .join('')}</div>
  </div>`);
  const sw = (k) => {
    bank.seg = k;
    $('#sq').hidden = k !== 'q';
    $('#sn').hidden = k !== 'n';
    $$('[data-sg]', main).forEach((b) => b.classList.toggle('on', b.dataset.sg === k));
  };
  $$('[data-sg]', main).forEach((b) => (b.onclick = () => sw(b.dataset.sg)));
  sw(seg);
  wire();
  $$('[data-rd]', main).forEach(
    (b) =>
      (b.onclick = () => {
        const rd = b.dataset.rd,
          f = $('#fl').value;
        let L = s.items.filter(
          (q) =>
            (!rd || q.rd === rd) &&
            (f === 'all' ||
              (f === 'new' && res(q) === null) ||
              (f === 'wrong' && isWrong(q)) ||
              (f === 'flag' && S.flag[q.id])),
        );
        if ($('#rnd').checked) L = shuffle(L.slice());
        const n = +$('#num').value;
        if (n > 0) L = L.slice(0, n);
        if (!L.length) {
          toast('Không có câu nào khớp bộ lọc.');
          return;
        }
        start(L, s.name, { fresh: f !== 'all' });
      }),
  );
}
