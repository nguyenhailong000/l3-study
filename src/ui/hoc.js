/* ---------- Học: môn -> LM -> từng bài nhỏ ---------- */
Object.assign(I, {
  read: 'M12 6c-2-1.500-5-2-9-1.500v13c4-.5 7 0 9 1.500 2-1.500 5-2 9-1.500v-13C17 4 14 4.500 12 6zM12 6v13',
  quiz: 'M9 11l2 2 4-4M4 4h16v16H4z',
  spark: 'M12 3v5M12 16v5M3 12h5M16 12h5',
  warn: 'M12 4l9 16H3zM12 10v4M12 17v.5',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V15h7v-1.100A6 6 0 0 0 12 3z',
  cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
  plus: 'M12 5v14M5 12h14',
  gear: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6',
  undo: 'M9 7l-5 5 5 5M4 12h11a5 5 0 0 1 5 5',
});
const WPM = 100; // từ mỗi phút khi đọc để hiểu, dùng cho mọi ước tính phút đọc
const LS = (id) => D.LES[id] || [];
const key = (id, i) => `${id}:${i}`;
const rmin = (id, i) => Math.max(3, Math.round(LS(id)[i].w / WPM));
const RD = new Set(); // bài đã đọc
const nextLes = (id) => {
  const i = LS(id).findIndex((_, i) => !RD.has(key(id, i)));
  return i < 0 ? 0 : i;
};
const rdn = (id) => LS(id).filter((_, i) => RD.has(key(id, i))).length;
const left = (id) => LS(id).reduce((t, _, i) => t + (RD.has(key(id, i)) ? 0 : rmin(id, i)), 0);
const durE = (m) =>
    m >= 60 ? `${Math.floor(m / 60)} hr${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : `${m} min`,
  nQ = (n) => `${n} question${n > 1 ? 's' : ''}`;
const dur = (m) =>
  m >= 60 ? `${Math.floor(m / 60)} giờ${m % 60 ? ' ' + (m % 60) + ' phút' : ''}` : `${m} phút`;
/* câu hỏi của từng bài: theo mục mà câu đó trỏ tới */
const QL = {};
LM.forEach((l) => {
  const at = {};
  LS(l.id).forEach((x, i) => [x.h, ...x.s].forEach((h) => (at[h] = i)));
  QL[l.id] = LS(l.id).map(() => []);
  (BYLM[l.id] || []).forEach((q) => {
    const i = at[q.l[0][1]];
    if (i !== undefined) QL[l.id][i].push(q);
  });
});
const exq = (id, i) => {
  const k = key(id, i),
    L = QL[id][i].filter((q) => q.o && !q.v).sort((a, b) => plain(b.e).length - plain(a.e).length),
    n = L.length,
    o = ((st.off[k] || 0) * 3) % Math.max(3, n - (n % 3));
  return L.slice(o, o + 3);
};
const exd = (id, i) => {
  const L = exq(id, i);
  return L.length && L.every((q) => st.iq[q.id]);
};
Object.assign(st, { ro: null, lo: null, les: 0 });
const PT = (l) => ((l.p * l.ok) / 100).toFixed(1).replace('.', ',');

/* cột trái: các LM; cột phải: từng bài nhỏ của LM đang chọn */
const lmCard = (n, on) => {
  const l = ML[n.id],
    N = LS(l.id).length,
    k = rdn(l.id),
    m = left(l.id);
  return `<button class="lmc ${on ? 'on' : ''}" data-a="pl:${l.id}" ${on ? 'aria-current="true"' : ''}><b>LM${l.n}. ${esc(l.t)}</b><i class="pbar"><u style="transform:scaleX(${k / N})"></u></i><span><em>${k === N ? 'Completed' : `${durE(m)} left`}</em><em class="n">${PT(l)}<small>/${l.p.toFixed(1).replace('.', ',')} pts</small></em></span></button>`;
};
const lrow = (a, i, t, m, d) =>
  `<button class="lrw ${d ? 'isd' : ''}" data-a="${a}"><i class="dot">${d ? ic('ok') : ''}</i>${ic(i)}<span>${t}</span><small>${m}</small></button>`;
const lesList = (id) =>
  `<div class="lsl">${LS(id)
    .map((x, i) => {
      const e = exq(id, i).length,
        q = QL[id][i].length;
      return `<section><h3><span class="n">${i + 1}</span>${esc(x.t)}</h3>${lrow(`les:${id}:${i}`, 'read', 'Reading', `${rmin(id, i)} min`, RD.has(key(id, i)))}${e ? lrow(`lex:${id}:${i}`, 'quiz', 'Practice questions', nQ(e), exd(id, i)) : ''}${q > e ? lrow(`lqb:${id}:${i}`, 'bank', 'Question bank', nQ(q), false) : ''}</section>`;
    })
    .join('')}</div>`;
VIEW.learn = () => {
  const s = SUB[st.ls],
    tot = s.lm.reduce((t, n) => t + left(n.id), 0),
    N = s.lm.reduce((t, n) => t + LS(n.id).length, 0),
    k = s.lm.reduce((t, n) => t + rdn(n.id), 0);
  if (!wide()) {
    if (st.lo) {
      const l = ML[st.lo];
      return page(
        `LM${l.n}. ${esc(l.t)}`,
        `<button class="bkb" data-a="pl0">${ic('back')}${s.n}</button><div class="lmh"><i class="pbar"><u style="transform:scaleX(${rdn(l.id) / LS(l.id).length})"></u></i><p class="mu">${rdn(l.id)}/${LS(l.id).length} lessons read, ${durE(left(l.id))} left</p></div>${lesList(l.id)}`,
        'ln lv2',
      );
    }
    return page(
      'Học',
      `<div class="cs hsc su">${SUB.map((x, i) => chip('learn', i, x.n, st.ls === i)).join('')}</div><p class="mu sbs">${k}/${N} lessons read, ${durE(tot)} left</p><div class="lmcs">${s.lm.map((n) => lmCard(n)).join('')}</div><button class="lk cd" data-a="go:form"><span><b>Công thức</b><small>Tất cả công thức trong note</small></span>${ic('go')}</button>`,
      'ln',
    );
  }
  const on =
      st.lo && ML[st.lo].s === st.ls
        ? st.lo
        : (
            s.lm.find((n) => rdn(n.id) && rdn(n.id) < LS(n.id).length) ||
            s.lm.find((n) => rdn(n.id) < LS(n.id).length) ||
            s.lm[0]
          ).id,
    l = ML[on];
  return frame(
    `<div class="lp2"><aside class="lpl scr2"><div class="sws" role="group" aria-label="Chọn môn">${SUB.map((x, i) => `<button data-a="learn:${i}" class="${st.ls === i ? 'on' : ''}" title="${x.n}" aria-label="${x.n}">${x.k}</button>`).join('')}</div><header class="sbh"><h1>${s.n}</h1><i class="pbar"><u style="transform:scaleX(${k / N})"></u></i><p><span>${tot ? `${durE(tot)} left` : 'Completed'}</span><span class="n">${have(s)}<small>/${s.p} pts</small></span></p></header>${s.lm.map((n) => lmCard(n, n.id === on)).join('')}</aside><div class="scr lpr"><section class="lpi" aria-label="LM${l.n}. ${esc(l.t)}">${lesList(on)}</section></div></div>`,
    'lpf',
  );
};

/* ---------- một bài đọc ---------- */
const lesHTML = (id, i) => {
  const b = noteHTML(id),
    L = LS(id),
    at = (h) => (h ? b.indexOf(`<h3 id="${h}"`) : 0);
  return b.slice(at(L[i].h), L[i + 1] ? at(L[i + 1].h) : b.length).replace(/^<h3[^>]*>.*?<\/h3>/s, '');
};
const step = (id, i, d) => {
  const l = ML[id],
    k = LM.indexOf(l);
  if (LS(id)[i + d]) return [id, i + d];
  const n = LM[k + d];
  return n && [n.id, d > 0 ? 0 : LS(n.id).length - 1];
};
VIEW.note = () => {
  const id = st.lm,
    i = st.les,
    l = ML[id],
    s = SUB[l.s],
    L = LS(id),
    x = L[i],
    d = RD.has(key(id, i)),
    E = exq(id, i),
    nx = step(id, i, 1),
    pv = step(id, i, -1),
    nl = nx && LS(nx[0])[nx[1]],
    pl = pv && LS(pv[0])[pv[1]];
  return frame(
    `<div class="nb"><div class="scr nsc"><div class="lhd"><button class="ib" data-a="back" aria-label="Về danh sách bài">${ic('back')}</button><span><small>${s.n}, LM${l.n}. ${esc(l.t)}</small><b>${esc(x.t)}</b></span><em class="n" id="lft">${rmin(id, i)} min</em>${edSw()}<i class="rdp"><u></u></i>${st.ed ? edBar() : ''}</div>
    <header class="nh2"><p class="mu">Lesson ${i + 1} of ${L.length}</p><h1>${esc(x.t)}</h1></header><article class="nt" data-h="n:${key(id, i)}"></article>
    ${E.length ? `<section class="iq" id="iq"><h2>Practice questions</h2><p class="mu">${E.length} câu của đúng phần vừa đọc. Bấm đáp án là có lời giải.</p>${E.map((q, k) => iqCard(q, k)).join('')}<div class="rw">${QL[id][i].length > E.length ? `<button class="gh" data-a="lqb:${id}:${i}">Làm cả ${QL[id][i].length} câu của bài này</button>` : ''}${QL[id][i].filter((q) => q.o && !q.v).length > 5 ? '<button class="gh" data-a="moreq">Đổi 3 câu khác</button>' : ''}</div></section>` : ''}
    <section class="fin ${d ? 'isd' : ''}"><small>${d ? 'Completed' : 'End of lesson'}</small><b>${esc(x.t)}</b>${nx ? `<button class="pr" data-a="fin">${d ? 'Next lesson' : 'Done, next lesson'}</button>` : '<button class="pr" data-a="fin">Done</button>'}</section>
    <nav class="pn">${pv ? `<button data-a="les:${pv[0]}:${pv[1]}"><small>Previous</small><span>${esc(pl.t)}</span></button>` : '<i></i>'}${nx ? `<button data-a="les:${nx[0]}:${nx[1]}"><small>Next${nx[0] !== id ? `, LM${ML[nx[0]].n}` : ''}</small><span>${esc(nl.t)}</span></button>` : ''}</nav></div></div>`,
    'nv',
  );
};

/* trình bày: đề mục, thuật ngữ, công thức, ví dụ, chú ý. Không đổi chữ của note */
const EMO = /^[\p{Extended_Pictographic}\uFE0F\u200D\s]+/u;
function prose(box) {
  $$('h3,h4', box).forEach((h) => {
    const t = h.textContent.replace(EMO, ''),
      m = t.match(/^((?:\d+\.)+\d*|[A-Z]\.)\s+(.*)$/s);
    if (h.children.length) {
      const f = h.firstChild;
      if (f.nodeType === 3) f.data = f.data.replace(EMO, '').replace(/^((?:\d+\.)+\d*|[A-Z]\.)\s+/, '');
    } else h.textContent = m ? m[2] : t;
  });
  /* ví dụ đóng thành khung riêng */
  $$(':scope>h4', box)
    .filter((h) => /\b(Example|Case|Ví dụ)\b/.test(h.textContent))
    .forEach((h) => {
      const s = document.createElement('section');
      s.className = 'exb';
      h.before(s);
      let n = h;
      while (n) {
        const x = n.nextSibling;
        s.append(n);
        if (x && x.nodeType === 1 && /^H[34]$/.test(x.tagName)) break;
        n = x;
      }
    });
  $$('blockquote', box).forEach((b) => {
    const s = $('strong', b),
      t = s ? s.textContent.replace(EMO, '') : '';
    const bad = /bẫy|nhầm|lỗi|lưu ý|rối|đừng|rủi ro/i.test(t);
    b.className = bad ? 'nw1' : 'tip';
    if (s && EMO.test(s.textContent)) {
      const c = $$('*', s).length;
      if (!c) s.textContent = t;
      else if (s.firstChild.nodeType === 3) s.firstChild.data = s.firstChild.data.replace(EMO, '');
      s.classList.add('lbl');
      s.insertAdjacentHTML('afterbegin', ic(bad ? 'warn' : 'bulb'));
    }
  });
  /* thuật ngữ được định nghĩa: tô màu nhấn; các chữ đậm khác giữ màu chữ */
  $$('li>strong:first-child,p>strong:first-child', box).forEach((s) => {
    if (s.closest('blockquote,td,.fh')) return;
    const p = s.previousSibling,
      t = s.textContent.trim();
    if (p && p.textContent.trim()) return;
    if (/^(Exhibit|Example)\s*\d/.test(t)) return s.classList.add('cap');
    if (t.length < 64) s.classList.add('kt');
  });
  $$('p>strong,li>strong', box).forEach((s) => {
    const n = s.nextSibling;
    if (
      !s.classList.contains('kt') &&
      !s.classList.contains('cap') &&
      !s.closest('blockquote') &&
      s.textContent.length < 48 &&
      n &&
      /^\s*(\([^)]*\)\s*)?(là|nghĩa là|:)(\s|$)/.test(n.textContent)
    )
      s.classList.add('kt');
    if (
      /^Exhibit \d/.test(s.textContent) &&
      s.nextElementSibling &&
      s.nextElementSibling.tagName !== 'STRONG'
    )
      s.classList.add('cap');
  });
  /* công thức đứng riêng một dòng */
  $$('math[display=block]', box).forEach((m) => {
    const k = m.closest('.katex') || m,
      d = document.createElement('div');
    d.className = 'eq';
    if (k.closest('td')) return;
    k.replaceWith(d);
    d.append(m);
  });
}
mountNote = () => {
  const b = $('article.nt:not(.sdn)');
  if (!b) return;
  b.innerHTML = lesHTML(st.lm, st.les);
  prose(b);
  dress(b);
  charts(b, st.lm);
  if (st.at) {
    const e = document.getElementById(st.at);
    e && setTimeout(() => e.scrollIntoView({ block: 'start' }));
    st.at = null;
  }
};
const spy = () => {
  const b = $('.nsc');
  if (!b) return;
  const B = $$('#toc .sub button'),
    H = $$('.nt h4', b),
    a = $('.nt', b),
    u = $('.rdp u'),
    m = rmin(st.lm, st.les),
    o = $('#lft');
  let k = -1;
  const f = () => {
    const r = b.getBoundingClientRect(),
      ar = a.getBoundingClientRect(),
      p = Math.min(1, Math.max(0, (r.bottom - ar.top) / ar.height));
    u.style.transform = `scaleX(${p})`;
    const lf = Math.round(m * (1 - p));
    o.textContent = p >= 1 || !lf ? '' : `${lf} min left`;
    let c = -1;
    H.forEach((h, i) => {
      if (h.getBoundingClientRect().top < r.top + 160) c = i;
    });
    if (c !== k) {
      B.forEach((x, i) => x.classList.toggle('on', i === c));
      k = c;
    }
  };
  b.addEventListener('scroll', f, { passive: true });
  f();
};

/* ---------- khung ôn kiến thức bên cạnh câu hỏi ---------- */
const sideOpen = (id, at) => {
  let i = LS(id).findIndex((x) => x.h === at || x.s.includes(at));
  if (i < 0) i = 0;
  const d = $('#sd'),
    l = ML[id];
  d.innerHTML = `<div class="sdb" data-a="sdx"></div><aside role="dialog" aria-label="Ôn lại kiến thức"><header><span><small>${SUB[l.s].n}, LM${l.n}</small><b>${esc(LS(id)[i].t)}</b></span><button class="cls" data-a="sdx">${ic('x')}<span>Đóng</span></button></header><div class="scr"><article class="nt sdn" data-h="n:${key(id, i)}"></article></div><footer><button class="pr" data-a="sdx">Quay lại câu hỏi</button></footer></aside>`;
  d.className = 'on';
  const b = $('.nt', d);
  b.innerHTML = lesHTML(id, i);
  prose(b);
  dress(b);
  charts(b, id);
  paintHL(d);
  const e = [...$$('h4', b)].find((h) => h.id === at);
  if (e) {
    e.classList.add('hit');
    e.scrollIntoView({ block: 'start' });
  }
  $('.cls', d).focus({ preventScroll: true });
};
const sdx = () => {
  const d = $('#sd');
  if (!d.className) return;
  d.className = 'out';
  setTimeout(() => {
    if (d.className === 'out') {
      d.className = '';
      d.replaceChildren();
    }
  }, 180);
};

/* ---------- bôi chữ trước, chọn tô sáng sau ---------- */
const HLS = {}; // vùng chữ -> [[đầu, cuối]]
const tnodes = (box) => {
  const w = document.createTreeWalker(box, 4, (n) =>
      n.parentElement.closest('math,svg,.zm,button,.tt') ? 2 : 1,
    ),
    T = [];
  let p = 0;
  while (w.nextNode()) {
    T.push([w.currentNode, p]);
    p += w.currentNode.length;
  }
  return T;
};
const paintHL = (root = document) =>
  $$('[data-h]', root).forEach((box) => {
    $$('mark.hl1', box).forEach((m) => {
      const p = m.parentNode;
      m.replaceWith(...m.childNodes);
      p.normalize();
    });
    (HLS[box.dataset.h] || []).forEach(([a, b], k) =>
      tnodes(box).forEach(([n, p]) => {
        const s = Math.max(0, a - p),
          e = Math.min(n.length, b - p);
        if (e <= s || !n.data.slice(s, e).trim()) return;
        const x = document.createRange();
        x.setStart(n, s);
        x.setEnd(n, e);
        const m = document.createElement('mark');
        m.className = 'hl1';
        m.dataset.k = k;
        x.surroundContents(m);
      }),
    );
  });
let sel1 = null;
const popHide = () => {
  const p = $('#hlp');
  p.className = '';
  sel1 = null;
};
const popAt = (r, h) => {
  const p = $('#hlp');
  p.innerHTML = h;
  p.className = 'on';
  const w = p.offsetWidth,
    x = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)),
    y = matchMedia('(pointer:coarse)').matches || r.top < 60 ? r.bottom + 10 : r.top - 52;
  p.style.left = x + 'px';
  p.style.top = Math.min(innerHeight - 60, y) + 'px';
};
const popSel = () => {
  const s = getSelection();
  if (!s.rangeCount || s.isCollapsed || !s.toString().trim()) return;
  const r = s.getRangeAt(0),
    c = r.commonAncestorContainer,
    el = c.nodeType === 1 ? c : c.parentElement,
    box = el.closest('[data-h]');
  if (!box) return;
  const off = (n, o) => {
    for (const [t, p] of tnodes(box)) {
      if (t === n) return p + o;
      const c = document.createRange();
      c.setStart(n, o);
      if (c.comparePoint(t, 0) >= 0) return p;
    }
    return Infinity;
  };
  const a = off(r.startContainer, r.startOffset),
    b = off(r.endContainer, r.endOffset);
  if (b <= a) return;
  sel1 = [box.dataset.h, a, Math.min(b, box.textContent.length)];
  popAt(r.getBoundingClientRect(), `<button data-a="hlon">${ic('mark')}Tô sáng</button>`);
};
document.addEventListener('pointerup', (e) => {
  if (e.target.closest('#hlp')) return;
  const m = e.target.closest('mark.hl1');
  setTimeout(() => {
    if (m && getSelection().isCollapsed) {
      const b = m.closest('[data-h]');
      sel1 = [b.dataset.h, +m.dataset.k];
      return popAt(m.getBoundingClientRect(), `<button data-a="hloff">${ic('x')}Bỏ tô</button>`);
    }
    popSel();
  });
});
let sct;
document.addEventListener('selectionchange', () => {
  clearTimeout(sct);
  const s = getSelection();
  if (s.isCollapsed) {
    if (sel1 && sel1.length === 3) popHide();
    return;
  }
  if (matchMedia('(pointer:coarse)').matches) sct = setTimeout(popSel, 350);
});
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#hlp')) popHide();
});
document.addEventListener(
  'scroll',
  () => {
    if (sel1) popHide();
  },
  true,
);

/* ---------- trang xác nhận trước khi thi ---------- */
const exPart = (k) => {
  const g = groups(MK[st.mk].items),
    p =
      +k === 0
        ? g
        : +k === 1
          ? g.slice(0, 11)
          : +k === 2
            ? g.slice(11)
            : g.filter((x) => x.some((q) => !q.o));
  return {
    g: p,
    m: +k === 3 ? p.length * 12 : +k ? 132 : 264,
    t: `Mock ${st.mk + 1}${['', ', session 1', ', session 2', ', phần essay'][k]}`,
  };
};
VIEW.pre = () => {
  const p = exPart(st.pre),
    q = p.g.flat(),
    es = q.filter((x) => !x.o).length;
  const go2 =
    '<div class="rw"><button class="gh" data-a="prac:mock">Để sau</button><button class="pr" data-a="mstart">Bắt đầu thi</button></div>';
  return frame(
    `<div class="scr pg1 prx"><button class="bkb" data-a="prac:mock">${ic('back')}Mock exam</button><h1>${p.t}</h1><p class="mu">Đọc trước khi vào phòng thi. Đồng hồ chỉ chạy khi bạn bấm Bắt đầu thi.</p>
  <dl class="cd px3"><div><dt>Thời gian</dt><dd class="n">${dur(p.m)}</dd></div><div><dt>Số set</dt><dd class="n">${p.g.length}</dd></div><div><dt>Số câu</dt><dd class="n">${q.length}</dd>${es ? `<small>gồm ${es} câu essay</small>` : ''}</div></dl>
  ${st.saved ? `<div class="nw1">${ic('warn')}<p><b>Bạn còn một đề đang làm dở: ${esc(st.saved.title)}.</b> Bắt đầu đề này sẽ xóa bài làm dở đó. <button class="lnk" data-a="resume">Làm tiếp đề cũ</button></p></div>` : ''}
  <ul class="cd rul"><li>${ic('clock')}<span><b>Đồng hồ chạy liên tục.</b> Hết giờ là tự nộp bài.</span></li><li>${ic('quiz')}<span><b>Chỉ xem được đáp án sau khi nộp.</b> Trong lúc làm, bạn đổi đáp án và đánh dấu câu bao nhiêu lần cũng được.</span></li><li>${ic('pen')}<span><b>Câu essay gõ thẳng vào ô trả lời.</b> Bài tự lưu khi bạn gõ, chấm theo guideline answer.</span></li><li>${ic('flag')}<span><b>Tạm dừng được,</b> nhưng nên làm liền một mạch để đo đúng sức.</span></li></ul>
  ${wide() ? go2 : ''}</div>`,
    '',
    wide() ? '' : `<div class="dock">${go2}</div>`,
  );
};

/* ---------- ô viết essay ---------- */
const grow = (t) => {
  t.style.height = 'auto';
  t.style.height = Math.max(t.classList.contains('sm') ? 0 : 168, t.scrollHeight + 2) + 'px';
  const c = $('.ew b');
  if (c) c.textContent = t.value.trim() ? t.value.trim().split(/\s+/).length : 0;
};
document.addEventListener('input', (e) => {
  if (e.target.matches('.et')) grow(e.target);
});

Object.assign(A, {
  learn: (i) => {
    if (i !== '' && i !== undefined && !Number.isNaN(+i)) {
      st.ls = +i;
      st.ro = +i;
    }
    st.lo = null;
    A.go('learn');
  },
  pl: (id) => {
    st.lo = id;
    st.ls = ML[id].s;
    st.ro = st.ls;
    const s = $('.lpl') ? $('.lpl').scrollTop : 0;
    A.go('learn');
    if ($('.lpl')) $('.lpl').scrollTop = s;
  },
  pl0: () => {
    st.lo = null;
    A.go('learn');
  },
  les: (id, i) => {
    if (ML[id].s !== (st.view === 'note' ? ML[st.lm].s : -1)) st.ro = ML[id].s;
    st.lm = id;
    st.les = +i;
    st.ls = ML[id].s;
    st.lo = id;
    st.view = 'note';
    S = null;
    draw(1);
  },
  lex: (id, i) => {
    A.les(id, i);
    setTimeout(A.toq);
  },
  lqb: (id, i) => {
    st.from = 'note';
    st.lm = id;
    st.les = +i;
    const l = QL[id][i];
    start([...l.filter((q) => q.v), ...l.filter((q) => !q.v)], LS(id)[i].t);
  },
  lm: (id) => A.les(id, nextLes(id)),
  fin: () => {
    const [id, i] = [st.lm, st.les];
    markRead(id, i);
    const n = step(id, i, 1);
    n ? A.les(...n) : A.pl(id);
  },
  toq: () => {
    const e = $('#iq');
    e && e.scrollIntoView({ block: 'start' });
  },
  moreq: () => {
    const k = key(st.lm, st.les);
    st.off[k] = (st.off[k] || 0) + 1;
    draw(0);
    A.toq();
  },
  note: (id, at) => {
    if (S || st.view === 'rep') return sideOpen(id, at);
    const i = Math.max(
      0,
      LS(id).findIndex((x) => x.h === at || x.s.includes(at)),
    );
    st.at = at;
    A.les(id, i);
  },
  sdx,
  hlon: () => {
    const [k, a, b] = sel1;
    const L = (HLS[k] = HLS[k] || []);
    let s = a,
      e = b;
    HLS[k] = L.filter(([x, y]) => {
      if (y < s || x > e) return true;
      s = Math.min(s, x);
      e = Math.max(e, y);
      return false;
    });
    HLS[k].push([s, e]);
    getSelection().removeAllRanges();
    popHide();
    paintHL();
  },
  hloff: () => {
    HLS[sel1[0]].splice(sel1[1], 1);
    popHide();
    paintHL();
  },
  mgo: (k) => {
    st.pre = +k;
    st.view = 'pre';
    S = null;
    draw(1);
  },
  mstart: () => {
    const p = exPart(st.pre);
    st.saved = null;
    start(p.g.flat(), p.t);
    Object.assign(S, { exam: 1, ans: {}, left: p.m * 60 });
    draw(1);
    run();
  },
});
const markRead = (id, i) => {
  const k = key(id, i);
  if (!RD.has(k)) {
    RD.add(k);
    if (window.planDone) planDone(id, i);
  }
};
{
  const b0 = A.back;
  A.back = () => {
    if ($('#sd').className === 'on') return sdx();
    if (st.view === 'note') {
      st.lo = st.lm;
      return A.go('learn');
    }
    if (S && st.view === 'q' && !S.exam && !S.rep && st.from === 'note') {
      st.from = null;
      S = null;
      st.view = 'note';
      return draw(1);
    }
    b0();
  };
  const g0 = A.go;
  A.go = (v) => {
    sdx();
    g0(v);
  };
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') sdx();
});
