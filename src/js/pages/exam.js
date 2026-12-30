// Màn hình làm bài: câu hỏi, đáp án, giải thích, chấm điểm.
import { $, $$, esc, main } from '../dom.js';
import { closeD, openD } from '../drawer.js';
import { ic } from '../icons.js';
import { go, head } from '../router.js';
import { S, SETS, SUB, VIG, app, save } from '../state.js';
import { fmt, mday, noteTitle, res } from '../stats.js';

export function start(list, title, opt = {}) {
  if (!list.length) return;
  app.sess = {
    list,
    title,
    i: opt.i || 0,
    fresh: opt.fresh,
    shown: {},
    redo: {},
    sel: {},
    mock: opt.mock,
    test: opt.test ? { pick: {}, sec: 0, done: false, pos: 0 } : null,
  };
  if (!opt.fresh && opt.mock == null && opt.i == null) {
    const k = list.findIndex((q) => res(q) === null);
    if (k > 0) app.sess.i = k;
  }
  render();
}

const qt = (h) => `<div class="qt">${h}</div>`;
export function render() {
  document.body.classList.add('exm');
  clearInterval(app.timer);
  closeD();
  const L = app.sess.list,
    q = L[app.sess.i],
    mi = app.sess.mock,
    m = mi != null ? S.mock[mi] : app.sess.test || null,
    exam = m && !m.done;
  const own = app.sess.fresh || app.sess.redo[q.id];
  const picked = m ? m.pick[q.id] : own ? app.sess.shown[q.id] : S.ans[q.id] && S.ans[q.id].c;
  const revealed = m ? m.done : q.a ? !!picked : !!(app.sess.shown[q.id] || (!own && S.score[q.id] != null));
  const chosen = revealed || exam ? picked : app.sess.sel[q.id];
  let r = qt(q.q);
  if (q.a) {
    r += ['A', 'B', 'C']
      .slice(0, q.o ? q.o.length : 3)
      .map((o, k) => {
        let c = '';
        if (revealed) {
          if (o === q.a) c = 'ok';
          else if (o === picked) c = 'no';
        } else if (o === chosen) c = 'sel';
        return `<div class="opt ${c}" role="radio" tabindex="0" aria-checked="${o === chosen}" data-o="${o}"><span class="r">${o}</span>${qt(q.o ? q.o[k] : '')}${c === 'ok' ? `<span class="end">${ic('ok')}</span>` : c === 'no' ? `<span class="end">${ic('no')}</span>` : ''}</div>`;
      })
      .join('');
    if (revealed)
      r += `<div class="verdict ${picked === q.a ? 'ok' : 'no'}">${picked === q.a ? ic('ok') + '<span>Correct</span>' : picked ? ic('no') + '<span>Incorrect. Đáp án đúng là ' + q.a + '</span>' : 'Bỏ trống. Đáp án đúng là ' + q.a}</div>`;
    if (revealed && q.inf)
      r +=
        '<p class="sm mut">PDF Schweser không đánh dấu đáp án câu này; C là do mình suy ra từ phần explanation và Exhibit 2.</p>';
  } else {
    if (q.o)
      r += q.o
        .map(
          (o, k) =>
            `<div class="row" style="flex-wrap:nowrap;align-items:flex-start"><b>${'ABC'[k]})</b>${qt(o)}</div>`,
        )
        .join('');
    r += `<p class="sm mut">Essay · ${q.p} điểm${q.pg ? ' (PDF không ghi số điểm, mình tạm để 4)' : ''}</p>
  <textarea id="ta" placeholder="Viết câu trả lời (bullet ngắn, đúng command word)…">${esc(S.txt[q.id] || '')}</textarea>`;
    if (!revealed && !exam) r += '<p><button class="pri" id="show">Xem guideline answer</button></p>';
  }
  if (revealed) {
    r += `<div class="expl"><span class="eyebrow">${q.a ? 'Explanation' : 'Guideline answer'} · Schweser</span>${qt(q.e)}</div>`;
    if (!q.a)
      r += `<div class="row">
    <b>Tự chấm:</b>${Array.from({ length: q.p + 1 }, (_, k) => `<button data-sc="${k}" class="${S.score[q.id] === k ? 'pri' : ''}">${k}</button>`).join('')}<span class="sm mut">dưới 70% điểm sẽ vào sổ câu sai</span>
  </div>`;
    if (q.l.length)
      r += `<div class="notebox"><div class="sm mut">Ôn lại trong note · ${esc(noteTitle(q.l[0][0]))}</div>${q.l.map((x, k) => (k ? `<div class="sm"><a class="l" data-l="${k}">${esc(x[2])}</a></div>` : `<button class="pri" data-l="0" style="margin:8px 0">${ic('book')} ${esc(x[2])}</button>`)).join('')}</div>`;
    if (!m) r += '<p><button id="again">↺ Làm lại câu này</button></p>';
  }
  const prevV = main.querySelector('.pane.vig'),
    top = prevV && prevV.dataset.v === q.v ? prevV.scrollTop : 0;
  if (mi == null && !(m && m.done)) {
    S.run = {
      ids: L.map((x) => x.id),
      title: app.sess.title,
      i: app.sess.i,
      fresh: app.sess.fresh,
      shown: app.sess.shown,
      redo: app.sess.redo,
      test: app.sess.test,
    };
    save();
  }
  const mark = (x) => {
    if (m) {
      if (!m.done) return m.pick[x.id] || S.txt[x.id] ? 'done' : '';
      const v = x.a ? (m.pick[x.id] ? m.pick[x.id] === x.a : null) : res(x);
      return v === null ? '' : v ? 'ok' : 'no';
    }
    const v = app.sess.fresh
      ? x.a
        ? app.sess.shown[x.id]
          ? app.sess.shown[x.id] === x.a
          : null
        : app.sess.shown[x.id]
          ? res(x)
          : null
      : res(x);
    return v === null ? '' : v ? 'ok' : 'no';
  };
  const strip =
    m && m.done
      ? `<div class="nums">${L.map((x, k) => `<b data-n="${k}" class="${mark(x)}${k === app.sess.i ? ' cur' : ''}">${k + 1}</b>`).join('')}</div>`
      : L.length <= 45
        ? `<div class="segs">${L.map((x, k) => `<i class="${mark(x)}${k === app.sess.i ? ' cur' : ''}"></i>`).join('')}</div>`
        : `<div class="prog"><i style="--v:${(app.sess.i + 1) / L.length}"></i></div>`;
  const canSub = q.a && !revealed && !exam,
    ti = q.si < 6 ? q.si + 1 + '. ' + SUB[q.si][1] : esc(SETS[q.si].name);
  main.innerHTML = `<div class="exam ${app.sess.seen ? '' : 'in'}"><div class="ehead">
    <div>
      <button id="quit" class="ib" aria-label="Thoát">${ic('x')}</button><span class="ttl mut sm">${esc(app.sess.title)}</span>
    </div>
    <button id="pl" aria-label="Danh sách câu">${app.sess.i + 1} / ${L.length}</button>
    <div>${m ? `<b id="clk" class="sm" ${m.done ? 'hidden' : ''}>${fmt(m.sec)}</b>` : `<span class="mode">${ic('bolt')} Instant</span>`}<button id="flg" class="ib ${S.flag[q.id] ? 'on' : ''}" aria-label="${S.flag[q.id] ? 'Bỏ lưu câu này' : 'Lưu câu này'}">${ic('mark')}</button>${exam ? '<button class="pri" id="sub">Finish</button>' : ''}${m && m.done ? '<button id="res">Result</button>' : ''}</div>
  </div>${strip}
<div class="panes ${q.v ? '' : 'one'}">${q.v ? `<section class="pane vig" data-v="${q.v}">${qt(VIG[q.v])}</section>` : ''}<section class="pane" id="qp">
    <span class="chip">${ti}${q.m ? ' · ' + q.m : ''}</span>${r}</section>
  </div>
<div class="efoot"><button id="pv" ${app.sess.i ? '' : 'disabled'}>‹ Previous</button>${canSub ? `<button id="nx" ${app.sess.i < L.length - 1 ? '' : 'disabled'}>Skip</button><button class="pri" id="ok" ${chosen ? '' : 'disabled'}>Submit</button>` : app.sess.i < L.length - 1 ? '<button id="nx" class="pri">Next ›</button>' : (m && !exam) || !m ? '<button id="nx" class="pri" data-end="1">Done</button>' : '<button id="nx" class="pri" data-end="2">Finish</button>'}</div>
  </div>
  <div id="pal" class="card"></div>`;
  app.sess.seen = 1;
  const nv = main.querySelector('.pane.vig');
  if (nv) nv.scrollTop = top;
  const move = (k) => {
    app.sess.i = Math.max(0, Math.min(L.length - 1, k));
    if (m) {
      m.pos = app.sess.i;
      save();
    }
    render();
  };
  $('#pv').onclick = () => move(app.sess.i - 1);
  $('#nx').onclick = (e) => {
    const x = e.currentTarget.dataset.end;
    x === '1' ? $('#quit').click() : x === '2' ? $('#sub').click() : move(app.sess.i + 1);
  };
  $$('[data-n]', main).forEach((b) => (b.onclick = () => move(+b.dataset.n)));
  {
    const c = main.querySelector('.nums .cur');
    if (c) c.parentElement.scrollLeft = c.offsetLeft - c.parentElement.clientWidth / 2 + 17;
  }
  $('#quit').onclick = () => {
    if (
      mi == null &&
      !m &&
      L.every((x) => (x.a ? app.sess.shown[x.id] || (!app.sess.fresh && S.ans[x.id]) : 1))
    ) {
      delete S.run;
      save();
    }
    go(app.cur);
  };
  $('#pl').onclick = () => {
    const p = $('#pal');
    if (p.style.display === 'block') {
      p.style.display = 'none';
      p.classList.remove('on');
      return;
    }
    p.innerHTML =
      '<div class="dots">' +
      L.map((x, k) => {
        const c = mark(x);
        return `<b data-k="${k}" class="${c}${k === app.sess.i ? ' cur' : ''}${S.flag[x.id] ? ' fl' : ''}">${k + 1}</b>`;
      }).join('') +
      '</div>';
    p.style.display = 'block';
    p.classList.add('on');
    $$('[data-k]', p).forEach((b) => (b.onclick = () => move(+b.dataset.k)));
  };
  $('#flg').onclick = () => {
    S.flag[q.id] ? delete S.flag[q.id] : (S.flag[q.id] = 1);
    save();
    render();
  };
  $$('[data-o]', main).forEach((b) => {
    b.onclick = () => choose(b.dataset.o);
  });
  if ($('#ok')) $('#ok').onclick = submit;
  if ($('#again'))
    $('#again').onclick = () => {
      app.sess.redo[q.id] = 1;
      delete app.sess.shown[q.id];
      delete app.sess.sel[q.id];
      render();
    };
  if ($('#ta'))
    $('#ta').oninput = (e) => {
      S.txt[q.id] = e.target.value;
      save();
    };
  if ($('#show'))
    $('#show').onclick = () => {
      app.sess.shown[q.id] = 1;
      render();
      $('#qp').classList.add('pop');
    };
  $$('[data-sc]', main).forEach(
    (b) =>
      (b.onclick = () => {
        const t = $('#qp').scrollTop;
        S.score[q.id] = +b.dataset.sc;
        mday();
        const pass = S.score[q.id] >= q.p * 0.7;
        const a = S.ans[q.id] || {};
        a.w = a.w || !pass;
        a.cleared = pass;
        a.t = Date.now();
        S.ans[q.id] = a;
        save();
        render();
        head();
        $('#qp').scrollTop = t;
      }),
  );
  $$('[data-l]', main).forEach((b) => (b.onclick = () => openD(q.l[+b.dataset.l])));
  if ($('#sub'))
    $('#sub').onclick = () => {
      const blank = L.filter((x) => (x.a ? !m.pick[x.id] : !(S.txt[x.id] || '').trim())).length;
      if (!confirm(`Nộp bài? Còn ${blank} câu bỏ trống.`)) return;
      m.done = true;
      L.forEach((x) => {
        if (x.a && m.pick[x.id]) {
          const ok = m.pick[x.id] === x.a;
          const o = S.ans[x.id] || {};
          S.ans[x.id] = { c: m.pick[x.id], w: o.w || !ok, cleared: ok, t: Date.now() };
        }
      });
      mday();
      if (mi != null) {
        save();
        go('mocks');
      } else {
        delete S.run;
        save();
        app.last = { list: L, title: app.sess.title, test: m };
        go('result');
      }
    };
  if ($('#res')) $('#res').onclick = () => go(mi != null ? 'mocks' : 'result');
  if (exam)
    app.timer = setInterval(() => {
      m.sec++;
      const c = $('#clk');
      if (c) c.textContent = fmt(m.sec);
      if (m.sec % 5 === 0) save();
    }, 1000);
}

export function choose(o) {
  if (!app.sess) return;
  const q = app.sess.list[app.sess.i];
  if (!q.a || (q.o && 'ABC'.indexOf(o) >= q.o.length)) return;
  const m = app.sess.mock != null ? S.mock[app.sess.mock] : app.sess.test;
  if (m) {
    if (m.done) return;
    m.pick[q.id] = o;
    save();
  } else {
    if (app.sess.fresh || app.sess.redo[q.id] ? app.sess.shown[q.id] : S.ans[q.id] && S.ans[q.id].c) return;
    app.sess.sel[q.id] = o;
  }
  const t = $('#qp').scrollTop;
  render();
  $('#qp').scrollTop = t;
}

export function submit() {
  const q = app.sess.list[app.sess.i],
    o = app.sess.sel[q.id];
  if (!o || app.sess.mock != null || app.sess.test) return;
  mday();
  app.sess.shown[q.id] = o;
  const prev = S.ans[q.id] || {},
    ok = o === q.a;
  S.ans[q.id] = { c: o, w: prev.w || !ok, cleared: ok, t: Date.now() };
  save();
  const t = $('#qp').scrollTop;
  render();
  head();
  $('#qp').scrollTop = t;
  $('#qp').classList.add('pop');
  const v = $('.verdict');
  if (v) v.scrollIntoView({ block: 'nearest' });
}
