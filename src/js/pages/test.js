// Tab Test: chọn số câu, topic rồi bốc câu.
import { $, $$, main, page, toast } from '../dom.js';
import { TOP, chev, ic, tile } from '../icons.js';
import { start } from './exam.js';
import { S, SETS, SUB, save } from '../state.js';
import { dur, isWrong, res, shuffle } from '../stats.js';

function pool(f, tp) {
  return tp.map((i) =>
    SETS[i].items.filter(
      (q) =>
        q.a &&
        (f === 'smart' ||
          (f === 'new' && res(q) === null) ||
          (f === 'wrong' && isWrong(q)) ||
          (f === 'flag' && S.flag[q.id])),
    ),
  );
}

/* keeps questions of one vignette together, spreads them over the chosen topics, unseen questions first in smart mode */
export function draw(n, tp, f) {
  const T = pool(f, tp)
    .map((items) => {
      const g = {};
      items.forEach((q) => (g[q.v || q.id] = g[q.v || q.id] || []).push(q));
      const G = shuffle(Object.values(g));
      if (f === 'smart') {
        const rk = (x) => (x.some((q) => res(q) === null) ? 0 : x.some(isWrong) ? 1 : 2);
        G.sort((a, b) => rk(a) - rk(b));
      }
      return G;
    })
    .filter((x) => x.length);
  const c = T.map(() => 0),
    L = [];
  while (L.length < n) {
    let k = -1;
    T.forEach((g, i) => {
      if (g.length && (k < 0 || c[i] < c[k])) k = i;
    });
    if (k < 0) break;
    const x = T[k].shift();
    c[k] += x.length;
    L.push(...x);
  }
  return L.slice(0, n);
}

export function quick(test) {
  const L = draw(20, [0, 1, 2, 3, 4, 5], 'smart');
  begin(L, test ? 'Test 20' : 'Instant 20', test);
}

function begin(L, title, test) {
  if (!L.length) {
    toast('Không có câu nào khớp lựa chọn này.');
    return;
  }
  start(L, title, { fresh: true, test });
}

export function testPage() {
  const C = (S.cfg = S.cfg || { n: 20, t: [0, 1, 2, 3, 4, 5], f: 'smart' });
  const F = [
    ['smart', 'Smart'],
    ['new', 'New'],
    ['wrong', 'Mistakes'],
    ['flag', 'Saved'],
  ];
  const FT = {
    smart: 'Câu chưa làm trước, rồi tới câu sai, chia đều các topic.',
    new: 'Chỉ câu chưa làm.',
    wrong: 'Chỉ câu đang sai.',
    flag: 'Chỉ câu bạn đã lưu.',
  };
  page(`<div class="top">
    <h1 class="grow">Configure test</h1>
  </div>
  <div class="homeg">
    <div>
      <div class="card">
        <div class="row">
          <span class="grow">No. of questions</span><span class="big" id="cn"></span>
        </div><input type="range" id="rg" min="5" max="90" step="5" value="${C.n}" aria-label="Số câu"><div class="row sm mut">
          <span class="grow">5</span><span>90</span>
        </div>
<div class="row" style="margin-top:12px;padding-top:12px;border-top:1px solid var(--line)">
          <span class="mut">${ic('clock')}</span><span class="grow">Estimated time</span><b id="et"></b>
        </div>
        <div class="sm mut">Tính 3 phút mỗi câu: 12 điểm cho 4 câu, 1 phút mỗi điểm.</div>
      </div>
<div class="seg">${F.map(([k, v]) => `<button data-f="${k}">${v}</button>`).join('')}</div>
      <div class="sm mut" id="ft" style="margin:-6px 6px 0"></div>
<div class="two">
        <button class="go" id="t1">${ic('play')}<span><b>Start test</b><small>Chấm khi nộp bài</small></span></button><button class="go g" id="t2">${ic('bolt')}<span><b>Instant test</b><small>Giải thích từng câu</small></span></button>
      </div>
<div class="card li" data-go="mocks" style="padding:14px 16px">${tile('clock', '34,136,74')}<div class="grow">
          <b>Mock exam</b>
          <div class="sm mut">4 đề Schweser: essay và multiple choice</div>
        </div>
        ${chev}
      </div>
    </div>
<div>
      <div class="row" style="margin:4px 6px -4px">
        <b class="grow">Topics</b><a class="l" id="al"></a>
      </div>
      <div class="card list">${SUB.map(
        (
          [c, v],
          i,
        ) => `<div class="li" role="checkbox" tabindex="0" data-t="${i}">${tile(...TOP[i])}<div class="grow">
    <b>${i + 1}. ${v}</b><div class="sm mut" data-c="${i}"></div>
  </div>
  <span class="tick">${ic('ok')}</span>
  </div>`,
      ).join('')}</div>
    </div>
  </div>`);
  let P;
  const refill = () => (P = pool(C.f, [0, 1, 2, 3, 4, 5]));
  refill();
  const up = () => {
    save();
    const n = C.t.reduce((a, i) => a + P[i].length, 0),
      k = Math.min(C.n, n);
    $('#cn').textContent = k;
    $('#et').textContent = dur(k * 3);
    $('#rg').style.setProperty('--p', ((C.n - 5) / 85) * 100 + '%');
    $('#ft').textContent = FT[C.f] + ` Có ${n} câu phù hợp.`;
    $('#al').textContent = C.t.length === 6 ? 'All selected' : 'Select all';
    $$('[data-f]', main).forEach((b) => b.classList.toggle('on', b.dataset.f === C.f));
    $$('[data-t]', main).forEach((b) => {
      const on = C.t.includes(+b.dataset.t);
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', on);
    });
    $$('[data-c]', main).forEach((b) => (b.textContent = P[+b.dataset.c].length + ' câu'));
    $('#t1').disabled = $('#t2').disabled = !k;
  };
  $('#rg').oninput = (e) => {
    C.n = +e.target.value;
    up();
  };
  $$('[data-f]', main).forEach(
    (b) =>
      (b.onclick = () => {
        C.f = b.dataset.f;
        refill();
        up();
      }),
  );
  $$('[data-t]', main).forEach(
    (b) =>
      (b.onclick = () => {
        const i = +b.dataset.t;
        C.t = C.t.includes(i) ? C.t.filter((x) => x !== i) : [...C.t, i].sort();
        up();
      }),
  );
  $('#al').onclick = () => {
    C.t = C.t.length === 6 ? [] : [0, 1, 2, 3, 4, 5];
    up();
  };
  $('#t1').onclick = () => {
    const L = draw(C.n, C.t, C.f);
    begin(L, 'Test ' + L.length, true);
  };
  $('#t2').onclick = () => {
    const L = draw(C.n, C.t, C.f);
    begin(L, 'Instant ' + L.length, false);
  };
  up();
}
