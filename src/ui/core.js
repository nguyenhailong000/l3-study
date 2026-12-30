const D = window.D,
  CFG = window.CFG,
  V = 'b';
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const wide = () => innerWidth >= 900;
const SUB = [
  ['AA', 'Asset Allocation', 46, '#2456d6'],
  ['PC', 'Portfolio Construction', 46, '#0b7a5b'],
  ['PM', 'PM Pathway', 86, '#6a35d9'],
  ['DER', 'Derivatives & Risk', 33, '#c2410c'],
  ['PERF', 'Performance', 20, '#0f6f8f'],
  ['ETH', 'Ethics', 33, '#b0205f'],
].map(([k, n, p, c]) => ({ k, n, p, c }));
const NT = {},
  LM = [];
D.NOTES.forEach((n) => (NT[n.id] = n));
const BYLM = {},
  QQ = {};
D.SETS.forEach((s) =>
  s.items.forEach((q) => {
    QQ[q.id] = q;
    const l = q.l[0] && q.l[0][0];
    if (l && !s.mock) (BYLM[l] = BYLM[l] || []).push(q);
  }),
);
SUB.forEach((s, i) => {
  s.lm = D.NOTES.filter((n) => n.code === s.k && n.lm).sort((a, b) => a.lm - b.lm);
  s.lm.forEach((n) =>
    LM.push({ id: n.id, n: n.lm, t: n.title, s: i, p: s.p / s.lm.length, q: (BYLM[n.id] || []).length }),
  );
});
const ML = Object.fromEntries(LM.map((l) => [l.id, l]));
/* tiến độ thật được tính lại trước mỗi lần vẽ (real.js) */
const E0 = false;
LM.forEach((l) => ([l.ok, l.no] = [0, 0]));
const total = () => Math.round(LM.reduce((n, l) => n + (l.p * l.ok) / 100, 0));
const have = (s) => Math.round(s.lm.reduce((n, x) => n + (ML[x.id].p * ML[x.id].ok) / 100, 0));
let next = () =>
  LM.find((l) => rdn(l.id) && rdn(l.id) < LS(l.id).length && l.id === (st.lo || 'AA3')) ||
  LM.find((l) => rdn(l.id) < LS(l.id).length) ||
  LM[0];
const st = { view: 'home', lm: 'AA1', min: 45, open: CFG.open ?? null, sel: null };
let S = null; // phiên làm bài
const plain = (h) => {
  const d = document.createElement('div');
  d.innerHTML = h;
  return d.textContent.replace(/\s+/g, ' ').trim();
};
const I = {
  x: 'M6 6l12 12M18 6L6 18',
  ok: 'M5 12.5l4.5 4.5L19 7.5',
  back: 'M15 5l-7 7 7 7',
  go: 'M9 5l7 7-7 7',
  play: 'M8 5v14l11-7z',
  book: 'M5 4h13v16H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11',
  redo: 'M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4',
  pen: 'M4 20l1-4L16 5l3 3L8 19z',
  cut: 'M4 12h16M8 7.500c1-2 7-2.500 8 .5M16 16.500c-1 2-7 2.500-8-.5',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  map: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14',
  list: 'M4 6h16M4 12h16M4 18h10',
};
const ic = (k, c = '') =>
  `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}" pathLength="1"/></svg>`;

/* ---------- note: chữ, bảng, công thức, ảnh ---------- */
function dress(box) {
  $$('svg[viewBox]', box).forEach((v) => {
    if (v.closest('.fg') || v.classList.contains('ic')) return;
    let host = v.parentElement;
    const f = document.createElement('figure');
    f.className = 'fg';
    const b = v.viewBox.baseVal;
    v.style.cssText = `aspect-ratio:${b.width}/${b.height}`;
    v.removeAttribute('width');
    v.replaceWith(f);
    f.append(v);
    if (host.tagName === 'DIV' && !host.classList.contains('nt')) host.classList.add('fh');
  });
  if (!wide()) $$('.fg svg', box).forEach(bigText);
  $$('img', box).forEach((m) => {
    const f = document.createElement('figure');
    f.className = 'fg ph';
    m.loading = 'lazy';
    m.style.cssText = '';
    m.replaceWith(f);
    f.append(m);
  });
  $$('.fg', box).forEach((f) => {
    f.dataset.a = 'zoom';
    f.insertAdjacentHTML('beforeend', '<span class="zm">Chạm để xem lớn</span>');
  });
  $$('table', box).forEach((t) => {
    const w = document.createElement('div');
    w.className = 'tb';
    t.replaceWith(w);
    w.append(t);
    const hd = $$('thead th', t).map((x) => x.textContent.trim()),
      cells = $$('tbody td', t);
    const avg = cells.reduce((n, c) => n + c.textContent.length, 0) / (cells.length || 1);
    if (hd.length > 1 && hd.length < 6 && avg > 17 && !$('[rowspan],[colspan]', t)) {
      w.classList.add('stack');
      $$('tbody tr', t).forEach((r) => [...r.children].forEach((c, i) => (c.dataset.h = hd[i] || '')));
    }
  });
  $$('h3,h4', box).forEach(
    (h) => (h.innerHTML = h.innerHTML.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/gu, '')),
  );
  $$('math', box).forEach((m) => {
    if (m.closest('td')) return;
    const s = document.createElement('span');
    s.className = 'mw';
    m.replaceWith(s);
    s.append(m);
  });
}
/* điện thoại: phóng chữ trong biểu đồ tới mức lớn nhất mà không chữ nào đè nhau hay tràn khung */
function bigText(v) {
  const T = $$('text', v),
    b = v.viewBox.baseVal;
  if (!T.length || T.length > 70) return;
  const fs = T.map((t) => parseFloat(getComputedStyle(t).fontSize) || 13);
  const clash = () => {
    const r = T.map((t) => t.getBBox());
    return r
      .map(
        (p, i) =>
          p.x < b.x - 1 ||
          p.x + p.width > b.x + b.width + 1 ||
          p.y + p.height > b.y + b.height + 3 ||
          p.y < b.y - 3 ||
          r.some(
            (q, j) =>
              j > i &&
              p.x < q.x + q.width - 1 &&
              q.x < p.x + p.width - 1 &&
              p.y < q.y + q.height - 2 &&
              q.y < p.y + p.height - 2,
          ),
      )
      .filter(Boolean).length;
  };
  const base = clash();
  for (const k of [1.6, 1.45, 1.3, 1.15]) {
    T.forEach((t, i) => (t.style.fontSize = fs[i] * k + 'px'));
    if (clash() <= base) return;
  }
  T.forEach((t, i) => (t.style.fontSize = fs[i] + 'px'));
}
const noteHTML = (id) => D.BODIES[id] || '';
let mountNote = () => {
  const b = $('article.nt');
  if (!b) return;
  b.innerHTML = noteHTML(st.lm);
  dress(b);
  if (st.at) {
    const e = document.getElementById(st.at);
    e && e.scrollIntoView({ block: 'start' });
    st.at = null;
  }
  const toc = $('#toc');
  if (toc)
    toc.innerHTML = $$('h3', b)
      .map((h) => `<button data-a="jump:${h.id}">${esc(h.textContent)}</button>`)
      .join('');
};

/* ---------- câu hỏi ---------- */
function start(list, title) {
  S = { list, title, i: 0, r: [], cut: {} };
  st.sel = null;
  st.view = 'q';
  draw(1);
}
const pickLM = (id, n) => {
  const q = BYLM[id] || [];
  const solo = q.filter((x) => !x.v && x.o && x.e.length < 1500);
  return solo.slice(0, n);
};
const setOf = (id) => {
  const g = {};
  (BYLM[id] || []).forEach((q) => q.v && (g[q.v] = g[q.v] || []).push(q));
  return Object.values(g).find((x) => x.length === 4) || pickLM(id, 4);
};
const cur = () => S.list[S.i];
/* tách lời giải thành từng bước để hiện lần lượt */
function steps(q) {
  const d = document.createElement('div');
  d.innerHTML = q.e;
  const k = [...d.childNodes]
    .filter((n) => n.nodeType === 1 || n.textContent.trim())
    .map((n) => (n.nodeType === 1 ? n.outerHTML : `<p>${esc(n.textContent)}</p>`));
  return k.map((h, i) => `<div class="stp" style="--i:${Math.min(i, 7)}">${h}</div>`).join('');
}
const why = ['Chưa hiểu', 'Quên công thức', 'Đọc sai đề', 'Tính nhầm'];
function submit(sure) {
  const q = cur();
  if (!st.sel || S.r[S.i]) return;
  S.r[S.i] = { c: st.sel, ok: st.sel === q.a, sure };
  draw(0, 'rev');
}
const segs = () =>
  S.exam || S.list.length > 20
    ? `<i class="cur" style="flex:${S.i + 1};width:auto;border-radius:9px;transform:none"></i><i style="flex:${S.list.length - S.i - 1};width:auto;border-radius:9px"></i>`
    : S.list
        .map((_, i) => `<i class="${S.r[i] ? (S.r[i].ok ? 'ok' : 'no') : i === S.i ? 'cur' : ''}"></i>`)
        .join('');
const opts = (q, r) =>
  !q.o
    ? essayBody(q, r)
    : q.o
        .map((o, k) => {
          const L = 'ABC'[k];
          const c = r ? (L === q.a ? 'ok' : L === r.c ? 'no' : 'dim') : st.sel === L ? 'sel' : '';
          return `<div class="op ${c} ${S.cut[q.id + L] ? 'cut' : ''}"><button class="pk" data-a="pick:${L}"><b class="k">${c === 'ok' ? ic('ok', 'dr') : c === 'no' ? ic('x', 'dr') : L}</b><span class="tx">${o}</span></button>${r ? '' : `<button class="ct" data-a="cut:${L}" aria-label="Gạch đáp án ${L}">${ic('cut')}</button>`}</div>`;
        })
        .join('');
const noteLink = (q) =>
  q.l[0]
    ? `<button class="nl" data-a="note:${q.l[0][0]}:${q.l[0][1]}">${ic('book')}<span><small>Ôn lại đúng mục trong note</small>${esc(q.l[0][2].replace(/[\p{Extended_Pictographic}\uFE0F]+\s*/gu, ''))}</span>${ic('go')}</button>`
    : '';
const causes = (r) =>
  r.ok
    ? ''
    : `<div class="cz"><b>Vì sao bạn sai?</b><div>${why.map((w) => `<button data-a="why:${w}" class="${r.w === w ? 'on' : ''}">${w}</button>`).join('')}</div></div>`;
const score = () => S.r.filter((r) => r && r.ok).length;

/* ---------- điều khiển ---------- */
const A = {
  go: (v) => {
    st.view = v;
    S = null;
    draw(1);
  },
  lm: (id) => {
    st.lm = id;
    st.view = 'note';
    st.at = null;
    draw(1);
  },
  note: (id, at) => {
    st.back = S ? 'q' : st.view;
    st.lm = id;
    st.at = at;
    st.view = 'note';
    draw(1);
  },
  back: () => {
    st.view = S && st.back === 'q' ? 'q' : 'home';
    st.back = null;
    if (st.view === 'home') S = null;
    draw(1);
  },
  min: (m) => {
    st.min = +m;
    draw(0);
  },
  open: (i) => {
    st.open = st.open === +i ? null : +i;
    draw(0, 'opn');
  },
  tile: (id) => {
    st.tile = id;
    draw(0);
  },
  quiz: (id) => start(pickLM(id, 6), ML[id].t),
  set: (id) => start(setOf(id), 'Item set'),
  day: () => start(pickLM('AA1', 6), 'Buổi học hôm nay'),
  pick: (L) => {
    if (S.r[S.i]) return;
    st.sel = L;
    $$('.op').forEach((o, k) => o.classList.toggle('sel', 'ABC'[k] === L));
    $$('.sb').forEach((b) => (b.disabled = false));
  },
  cut: (L) => {
    const k = cur().id + L;
    S.cut[k] = !S.cut[k];
    $$('.op')['ABC'.indexOf(L)].classList.toggle('cut', S.cut[k]);
  },
  sure: () => submit(true),
  guess: () => submit(false),
  why: (w) => {
    S.r[S.i].w = w;
    $$('.cz button').forEach((b) => b.classList.toggle('on', b.textContent === w));
  },
  next: () => {
    st.sel = null;
    if (S.rep) return A.rep();
    if (S.i < S.list.length - 1) {
      S.i++;
      draw(1);
    } else {
      st.view = 'done';
      draw(1);
    }
  },
  jump: (id) => document.getElementById(id).scrollIntoView({ behavior: 'smooth', block: 'start' }),
  zoom: (_, el) => {
    const z = $('#zv');
    const c = el.firstElementChild.cloneNode(true);
    z.className = el.classList.contains('ph') ? 'on ph' : 'on';
    const b = c.viewBox && c.viewBox.baseVal;
    let r = b ? b.width / b.height : el.firstElementChild.naturalWidth / el.firstElementChild.naturalHeight;
    const rot = innerWidth < innerHeight && r > 1.15;
    const W = (rot ? innerHeight : innerWidth) - 60,
      H = (rot ? innerWidth : innerHeight) - 60,
      w = Math.min(W, H * r);
    c.style.cssText = `width:${w}px;height:${w / r}px;max-width:none;position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)${rot ? ' rotate(90deg)' : ''}`;
    z.replaceChildren(c);
    z.insertAdjacentHTML('beforeend', '<button data-a="shut" aria-label="Đóng">' + ic('x') + '</button>');
  },
  shut: () => {
    $('#zv').className = '';
    $('#zv').replaceChildren();
  },
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (!el) {
    if (e.target.closest('#zv')) A.shut();
    return;
  }
  const [f, ...a] = el.dataset.a.split(':');
  A[f](...a, el);
});
A.zoom = (
  (f) => (el) =>
    f(0, el)
)(A.zoom);
document.addEventListener('keydown', (e) => {
  if ($('#zv.on')) return e.key === 'Escape' && A.shut();
  if (st.view !== 'q' || e.target.closest('textarea')) return;
  const k = e.key.toUpperCase();
  if ('ABC'.includes(k)) A.pick(k);
  else if (k === 'ENTER') {
    if (e.target.closest('textarea,button')) return;
    e.preventDefault();
    if (S.exam) return A.enext();
    S.r[S.i] ? A.next() : submit(true);
  }
});
function draw(enter, cls = '') {
  if (S && S.exam && st.view === 'q') st.sel = S.ans[cur().id] || null;
  const keep = enter ? 0 : ($('.scr') || {}).scrollTop || 0;
  document.body.className = `${V} v-${st.view} ${enter ? 'ent' : ''} ${cls}`;
  $('#app').innerHTML = VIEW[st.view]();
  if (st.view === 'note') mountNote();
  $$('.qx').forEach(dress);
  if ($('.scr')) $('.scr').scrollTop = keep;
  {
    const w = $('.su'),
      o = w && w.querySelector('.on');
    if (o) w.scrollLeft = o.offsetLeft - 16;
  }
  if (window.after) after(enter, cls);
}
