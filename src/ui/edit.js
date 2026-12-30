/* ---------- sửa note ngay trong app: gạt Edit là gõ thẳng vào bài, tự lưu ---------- */
Object.assign(I, {
  bold: 'M7 5h6a3.500 3.500 0 0 1 0 7H7zM7 12h7a3.500 3.500 0 0 1 0 7H7z',
  ital: 'M10 5h8M6 19h8M14 5l-4 14',
  head: 'M6 5v14M18 5v14M6 12h12',
  ul: 'M9 6h11M9 12h11M9 18h11M4.500 6v.01M4.500 12v.01M4.500 18v.01',
  ol: 'M10 6h10M10 12h10M10 18h10M4 5l1.500-1v5M4 14h2.500L4 18h2.500',
  tbl: 'M4 5h16v14H4zM4 10h16M4 14.500h16M10 5v14',
  img: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15 9v.01',
  fwd: 'M15 7l5 5-5 5M20 12H9a5 5 0 0 0-5 5',
  menu: 'M4 7h16M4 12h16M4 17h16',
  bin: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
});
const EKEY = 'l3-note-edits-mau',
  EDT = {},
  ORG = (D.ORG1 = D.ORG1 || {}); // ORG giữ ở D để mở lại khung vẫn còn bản gốc
// EDT: bản sửa, bản gốc của từng bài
st.ed = false;
const cutAt = (id, i) => {
  const b = D.BODIES[id] || '',
    L = LS(id),
    at = (h) => (h ? b.indexOf(`<h3 id="${h}"`) : 0),
    s = b.slice(at(L[i].h), L[i + 1] ? at(L[i + 1].h) : b.length),
    m = s.match(/^<h3[^>]*>.*?<\/h3>/s);
  return [b, at(L[i].h), s, m ? m[0] : ''];
};
const putBody = (id, i, h) => {
  const [b, a, s, t] = cutAt(id, i);
  D.BODIES[id] = b.slice(0, a) + t + '\n' + h + '\n' + b.slice(a + s.length);
};
const rawOf = (id, i) => {
  const [, , s, t] = cutAt(id, i);
  return s.slice(t.length).trim();
};
const ALLOW = new Set(
  'P,BR,STRONG,B,EM,I,U,S,DEL,CODE,PRE,H4,H5,UL,OL,LI,BLOCKQUOTE,TABLE,THEAD,TBODY,TR,TH,TD,IMG,HR,SPAN,DIV,SUB,SUP,MARK,A,FIGURE'.split(
    ',',
  ),
);
/* bỏ mọi thứ chạy được và mọi định dạng lạ khi dán từ nơi khác */
function clean(box, paste) {
  $$('script,style,link,meta,iframe,object,embed,form,input,button,title,base,foreignObject', box).forEach(
    (e) => (e.closest('svg') && e.tagName === 'title' ? 0 : e.remove()),
  );
  $$('*', box).forEach((e) => {
    [...e.attributes].forEach((a) => {
      if (
        /^on/i.test(a.name) ||
        (/^(href|src|xlink:href|action)$/i.test(a.name) && !/^(https?:|data:image\/|#)/i.test(a.value.trim()))
      )
        e.removeAttribute(a.name);
    });
  });
  if (paste)
    $$('*', box)
      .reverse()
      .forEach((e) => {
        if (e.closest('math,svg')) return;
        let x = e;
        if (/^H[1-6]$/.test(e.tagName)) {
          x = document.createElement('h4');
          x.append(...e.childNodes);
          e.replaceWith(x);
        } else if (!ALLOW.has(e.tagName)) return e.replaceWith(...e.childNodes);
        [...x.attributes].forEach((a) => {
          if (!/^(src|href|colspan|rowspan)$/.test(a.name)) x.removeAttribute(a.name);
        });
        if (/^(SPAN|DIV)$/.test(x.tagName) && !$('table,p,ul,ol', x) && x.tagName === 'SPAN')
          x.replaceWith(...x.childNodes);
      });
  $$('img:not([src])', box).forEach((m) => m.remove());
  return box;
}
const frz = (b) => {
  $$('math', b).forEach((m) => {
    const s = m.closest('.katex') || m;
    s.contentEditable = 'false';
    s.dataset.fx = 1;
  });
  $$('svg', b).forEach((v) => {
    let h = v;
    while (h.parentElement !== b && h.parentElement.tagName === 'DIV') h = h.parentElement;
    h.contentEditable = 'false';
    h.dataset.fg = 1;
  });
};
const outHTML = (b) => {
  const c = b.cloneNode(true);
  $$('[contenteditable]', c).forEach((e) => e.removeAttribute('contenteditable'));
  $$('[data-fx],[data-fg]', c).forEach((e) => {
    delete e.dataset.fx;
    delete e.dataset.fg;
  });
  const ids = new Set();
  $$('[id]', c).forEach((e) => (ids.has(e.id) ? e.removeAttribute('id') : ids.add(e.id)));
  $$('h3', c).forEach((h) => {
    const n = document.createElement('h4');
    n.innerHTML = h.innerHTML;
    h.replaceWith(n);
  });
  return clean(c).innerHTML.trim();
};
/* EKEY: ô lưu cũ, chỉ còn đọc một lần để chuyển sang tiến độ */
/* ảnh có sẵn trong note chỉ lưu số thứ tự, khỏi lưu lại cả ảnh */
const srcs = (h) => [...h.matchAll(/src="(data:[^"]+)"/g)].map((m) => m[1]);
const pack = (k) => {
  const o = srcs(ORG[k]);
  return EDT[k].replace(/src="(data:[^"]+)"/g, (m, u) => {
    const n = o.indexOf(u);
    return n < 0 ? m : `src="org:${n}"`;
  });
};
const store = () => persist() !== false; // một bản duy nhất, nằm trong tiến độ (ui/real.js)
const keep1 = (id, i, h) => {
  const k = key(id, i);
  if (!(k in ORG)) ORG[k] = rawOf(id, i);
  if (h === ORG[k]) delete EDT[k];
  else EDT[k] = h;
  putBody(id, i, h);
  LS(id)[i].w = plain(h.replace(/<svg.*?<\/svg>|<annotation.*?<\/annotation>/gs, ' ')).split(' ').length;
};
try {
  Object.entries(JSON.parse(localStorage.getItem(EKEY) || '{}')).forEach(([k, h]) => {
    const [id, i] = k.split(':');
    if (!LS(id)[i]) return;
    const o = srcs(ORG[k] || rawOf(id, +i)),
      d = document.createElement('template');
    d.innerHTML = h.replace(/src="org:(\d+)"/g, (_, n) => `src="${o[n] || ''}"`);
    clean(d.content);
    keep1(id, +i, d.innerHTML);
  });
} catch {}

/* chỗ tô sáng tính theo vị trí chữ: sửa xong thì tìm lại đúng đoạn đó */
const shown = (h) => {
  const b = document.createElement('article');
  b.className = 'nt';
  b.innerHTML = h;
  prose(b);
  dress(b);
  return tnodes(b)
    .map(([n]) => n.data)
    .join('');
};
const moveHL = (k, a, b) => {
  const H = HLS['n:' + k];
  if (!H || !H.length || a === b) return;
  const x = shown(a),
    y = shown(b);
  HLS['n:' + k] = H.flatMap(([s, e]) => {
    const t = x.slice(s, e);
    let best = -1;
    for (let p = y.indexOf(t); p >= 0; p = y.indexOf(t, p + 1))
      if (best < 0 || Math.abs(p - s) < Math.abs(best - s)) best = p;
    return best < 0 ? [] : [[best, best + t.length]];
  });
};

let base = '',
  was0 = ''; // nội dung lúc mở, để gõ rồi xóa lại không tính là sửa
let eb = null,
  ek = null,
  eT = 0,
  dirty = 0,
  HI = [],
  hp = 0; // khung đang sửa, bài, lịch sử hoàn tác
const say1 = (t, bad) => {
  const e = $('#eds');
  if (e) {
    e.textContent = t;
    e.className = bad ? 'bad' : '';
  }
};
const edFlush = () => {
  if (!eb || !dirty) return;
  clearTimeout(eT);
  dirty = 0;
  const [id, i] = ek,
    k = key(id, i),
    was = rawOf(id, i);
  let h = outHTML(eb);
  if (h === base) h = was0;
  keep1(id, i, h);
  moveHL(k, was, h);
  const ok = store();
  say1(ok ? 'Đã lưu' : 'Chưa lưu được: bộ nhớ trình duyệt đầy hoặc bị chặn', !ok);
  const r = $('#edr');
  if (r) r.hidden = !(k in EDT);
};
const caret = () => {
  const s = getSelection();
  if (!s.rangeCount || !eb.contains(s.anchorNode)) return 0;
  const r = document.createRange();
  r.selectNodeContents(eb);
  r.setEnd(s.anchorNode, s.anchorOffset);
  return r.toString().length;
};
const setCaret = (p) => {
  const w = document.createTreeWalker(eb, 4);
  let n;
  while ((n = w.nextNode())) {
    if (p <= n.length) {
      getSelection().collapse(n, p);
      return;
    }
    p -= n.length;
  }
};
const snap = () => {
  const h = eb.innerHTML;
  if (HI[hp] && HI[hp][0] === h) return;
  HI = HI.slice(0, hp + 1);
  HI.push([h, caret()]);
  if (HI.length > 80) HI.shift();
  hp = HI.length - 1;
  edBtn();
};
const edBtn = () => {
  const u = $('[data-e=undo]'),
    r = $('[data-e=redo]');
  if (u) {
    u.disabled = hp < 1;
    r.disabled = hp >= HI.length - 1;
  }
};
const touch = (now) => {
  dirty = 1;
  say1('Đang lưu');
  clearTimeout(eT);
  const f = () => {
    if (!eb) return;
    snap();
    edFlush();
  };
  now ? f() : (eT = setTimeout(f, 500));
};
const back1 = (d) => {
  if (dirty) {
    snap();
    edFlush();
  }
  if (!HI[hp + d]) return;
  hp += d;
  eb.innerHTML = HI[hp][0];
  frz(eb);
  setCaret(HI[hp][1]);
  dirty = 1;
  edFlush();
  edBtn();
};
const at1 = (sel) => {
  const s = getSelection();
  if (!s.rangeCount) return null;
  const n = s.anchorNode,
    e = n && (n.nodeType === 1 ? n : n.parentElement);
  return e && eb.contains(e)
    ? e.closest(sel) && eb.contains(e.closest(sel)) && e.closest(sel) !== eb
      ? e.closest(sel)
      : null
    : null;
};
const ins = (h) => {
  eb.focus();
  if (!at1('*') && getSelection().anchorNode !== eb) {
    const r = document.createRange();
    r.selectNodeContents(eb);
    r.collapse(false);
    getSelection().removeAllRanges();
    getSelection().addRange(r);
  }
  document.execCommand('insertHTML', false, h);
  frz(eb);
  touch(1);
};
/* công thức chèn thẳng vào dòng đang gõ; con trỏ đứng ngay sau */
const insFx = (h) => {
  const x = document.createElement('div');
  x.innerHTML = h;
  const el = x.firstChild,
    s = getSelection();
  if (!s.rangeCount || !eb.contains(s.anchorNode) || s.anchorNode === eb) {
    const p = document.createElement('p');
    eb.append(p);
    s.collapse(p, 0);
  }
  const r = s.getRangeAt(0);
  r.deleteContents();
  const sp = document.createTextNode('\u00a0');
  r.insertNode(sp);
  r.insertNode(el);
  s.collapse(sp, 1);
  frz(eb);
  touch(1);
};
const block = (t) => {
  const on = at1(t);
  document.execCommand('formatBlock', false, on ? 'P' : t);
  if (on && t === 'blockquote') {
    const q = at1('blockquote');
    if (q) q.replaceWith(...q.childNodes);
  }
};

/* danh sách: gói các đoạn đang chọn; bấm lại trong danh sách thì trả về đoạn thường */
const lst = (t) => {
  const li = at1('li');
  if (li) {
    const c = li.parentElement;
    if (c.tagName.toLowerCase() !== t) {
      const n = document.createElement(t),
        s = getSelection(),
        a = s.anchorNode,
        o = s.anchorOffset;
      n.append(...c.childNodes);
      c.replaceWith(n);
      return s.collapse(a, o);
    }
    return document.execCommand('outdent');
  }
  const s = getSelection(),
    r = s.getRangeAt(0),
    a = s.anchorNode,
    o = s.anchorOffset,
    B = $$('p,h4', eb).filter((p) => r.intersectsNode(p) && !p.closest('td,th'));
  if (!B.length) return;
  const u = document.createElement(t);
  B[0].before(u);
  B.forEach((p) => {
    const l = document.createElement('li');
    l.append(...p.childNodes);
    if (!l.firstChild) l.append(document.createElement('br'));
    u.append(l);
    p.remove();
  });
  a.nodeType === 3 && u.contains(a) ? s.collapse(a, o) : s.collapse(u.lastChild, 0);
};

/* công thức: gõ LaTeX, xem ngay kết quả */
const tex = (t, d) => {
  const x = document.createElement('div');
  x.innerHTML = katex.renderToString(t, {
    output: 'mathml',
    displayMode: d,
    throwOnError: true,
    strict: false,
  });
  return x.firstElementChild.outerHTML;
};
let fxE = null,
  fxR = null;
const fxSheet = (el) => {
  fxE = el;
  const s = getSelection();
  fxR = s.rangeCount && eb.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null;
  const m = el && $('math', el),
    a = el && $('annotation', el);
  sheet(
    `<div id="fxs"><h2>${el ? 'Sửa công thức' : 'Thêm công thức'}</h2><label for="fxt">LaTeX</label><textarea id="fxt" spellcheck="false" rows="4" placeholder="\\frac{D_1}{P_0} + g">${el ? esc(a ? a.textContent : '') : ''}</textarea><div id="fxp" class="eq"></div><label class="cl1"><input type="checkbox" id="fxd" ${!el || (m && m.getAttribute('display') === 'block') ? 'checked' : ''}><span>Đứng riêng một dòng</span></label><div class="rw">${el ? '<button class="gh" data-a="fxdel">Xóa</button>' : '<button class="gh" data-a="shutd">Hủy</button>'}<button class="pr" data-a="fxok">${el ? 'Cập nhật' : 'Thêm'}</button></div></div>`,
  );
  fxShow();
  $('#fxt').focus();
};
const fxShow = () => {
  const p = $('#fxp'),
    t = $('#fxt').value.trim(),
    b = $('#fxs .pr');
  try {
    p.innerHTML = t ? tex(t, $('#fxd').checked) : '';
    p.className = 'eq';
    b.disabled = !t;
  } catch {
    p.textContent = 'Công thức chưa đúng cú pháp LaTeX';
    p.className = 'eq bad';
    b.disabled = true;
  }
};
document.addEventListener('input', (e) => {
  if (e.target.closest && e.target.closest('#fxs')) fxShow();
});
const backR = () => {
  eb.focus();
  if (fxR) {
    const s = getSelection();
    s.removeAllRanges();
    s.addRange(fxR);
  }
};

/* ảnh: thu nhỏ rồi chèn */
const addImg = async (f) => {
  try {
    const b = await createImageBitmap(f),
      k = Math.min(1, 1400 / b.width),
      c = document.createElement('canvas');
    c.width = b.width * k;
    c.height = b.height * k;
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.fillRect(0, 0, c.width, c.height);
    x.drawImage(b, 0, 0, c.width, c.height);
    backR();
    ins(`<p><img class="nimg" src="${c.toDataURL('image/webp', 0.85)}" alt=""></p><p><br></p>`);
  } catch {
    say1('Không đọc được ảnh này', 1);
  }
};

const EB = [
  ['undo', 'undo', 'Hoàn tác'],
  ['redo', 'fwd', 'Làm lại'],
  0,
  ['h', 'head', 'Đề mục'],
  ['b', 'bold', 'In đậm'],
  ['i', 'ital', 'In nghiêng'],
  ['ul', 'ul', 'Danh sách'],
  ['ol', 'ol', 'Danh sách đánh số'],
  ['q', 'bulb', 'Khung ghi chú'],
  0,
  ['fx', 'sum', 'Công thức'],
  ['tb', 'tbl', 'Bảng'],
  ['im', 'img', 'Ảnh'],
];
const edBar = () =>
  `<div class="edb" role="toolbar" aria-label="Chỉnh sửa note"><div class="edt1">${EB.map((x) => (x ? `<button data-e="${x[0]}" aria-label="${x[2]}" title="${x[2]}">${ic(x[1])}</button>` : '<i></i>')).join('')}</div><span id="eds" role="status"></span><button id="edr" data-a="edorg" ${key(st.lm, st.les) in EDT ? '' : 'hidden'}>Về bản gốc</button><span class="tbx" hidden><button data-e="r+">Thêm hàng</button><button data-e="c+">Thêm cột</button><button data-e="r-">Xóa hàng</button><button data-e="c-">Xóa cột</button></span></div>`;
const edSw = () =>
  `<button class="esw" role="switch" aria-checked="${st.ed}" data-a="edt">${ic('pen')}<span>Edit</span><i></i></button>`;
const doE = (c) => {
  if (!eb) return;
  if (c === 'undo') return back1(-1);
  if (c === 'redo') return back1(1);
  if (!at1('*') && getSelection().anchorNode !== eb) {
    eb.focus();
  }
  if (c === 'fx') return fxSheet(null);
  if (c === 'im') {
    const s = getSelection();
    fxR = s.rangeCount && eb.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null;
    const f = document.createElement('input');
    f.type = 'file';
    f.accept = 'image/*';
    f.onchange = () => f.files[0] && addImg(f.files[0]);
    return f.click();
  }
  if (c === 'tb')
    return ins(
      `<table><thead><tr><th>Cột 1</th><th>Cột 2</th><th>Cột 3</th></tr></thead><tbody>${'<tr><td><br></td><td><br></td><td><br></td></tr>'.repeat(2)}</tbody></table><p><br></p>`,
    );
  const td = at1('td,th');
  if (/^[rc][+-]$/.test(c)) {
    if (!td) return;
    const tr = td.parentElement,
      n = [...tr.children].indexOf(td),
      t = td.closest('table');
    if (c === 'r+') {
      const r = document.createElement('tr');
      r.innerHTML = '<td><br></td>'.repeat(tr.children.length);
      tr.closest('thead') ? ($('tbody', t) || t).prepend(r) : tr.after(r);
    }
    if (c === 'c+')
      $$('tr', t).forEach((r) => {
        const x = document.createElement(r.closest('thead') ? 'th' : 'td');
        x.innerHTML = '<br>';
        r.children[Math.min(n, r.children.length - 1)].after(x);
      });
    if (c === 'r-') {
      tr.remove();
      if (!$('td', t)) t.remove();
    }
    if (c === 'c-') {
      $$('tr', t).forEach((r) => r.children[n] && r.children[n].remove());
      if (!$('td,th', t)) t.remove();
    }
    return touch(1);
  }
  ({
    b: () => document.execCommand('bold'),
    i: () => document.execCommand('italic'),
    ul: () => lst('ul'),
    ol: () => lst('ol'),
    h: () => block('h4'),
    q: () => block('blockquote'),
  })[c]();
  touch(1);
};
/* giữ con trỏ trong bài khi bấm thanh công cụ */
document.addEventListener('mousedown', (e) => {
  if (e.target.closest('.edb [data-e]')) e.preventDefault();
});
document.addEventListener(
  'click',
  (e) => {
    if (!e.target.closest) return;
    const b = e.target.closest('[data-e]');
    if (b) return doE(b.dataset.e);
    if (!eb) return;
    const f = e.target.closest('[data-fx]');
    if (f && eb.contains(f)) return fxSheet(f);
    if (e.target.closest('[data-a]') && !e.target.closest('#dlg')) {
      if (dirty) snap();
      edFlush();
    }
  },
  true,
);
document.addEventListener('selectionchange', () => {
  const x = $('.tbx');
  if (!x || !eb) return;
  x.hidden = !at1('td,th');
  [
    ['b', 'bold'],
    ['i', 'italic'],
  ].forEach(([k, c]) => {
    const b = $(`[data-e=${k}]`);
    let on = false;
    try {
      on = document.queryCommandState(c);
    } catch {}
    b.classList.toggle('on', on);
  });
  $('[data-e=h]').classList.toggle('on', !!at1('h4'));
  $('[data-e=q]').classList.toggle('on', !!at1('blockquote'));
});
addEventListener('pagehide', () => edFlush());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) edFlush();
});

/* gõ kiểu Obsidian: "- ", "1. ", "## ", "> " ở đầu dòng, $latex$ thành công thức */
const lineKeys = (e) => {
  const s = getSelection(),
    n = s.anchorNode;
  if (!s.isCollapsed || !n || n.nodeType !== 3) return;
  const o = s.anchorOffset,
    t = n.data.slice(0, o);
  const wipe = (len) => {
    const r = document.createRange();
    r.setStart(n, o - len);
    r.setEnd(n, o);
    s.removeAllRanges();
    s.addRange(r);
  };
  if (e.data === ' ') {
    const m = t.match(/^\s*(-|\*|1\.|#{1,4}|>)$/),
      p = at1('p,div,li,td,th,h4,blockquote');
    if (!m || (p && p.tagName !== 'P' && p.tagName !== 'DIV') || (p && p.textContent.indexOf(t) !== 0))
      return;
    e.preventDefault();
    n.deleteData(0, o);
    if (!p) return;
    if (!p.textContent) p.innerHTML = '<br>';
    s.collapse(p, 0);
    /^[-*1]/.test(m[1]) ? lst(m[1][0] === '1' ? 'ol' : 'ul') : block(m[1] === '>' ? 'blockquote' : 'h4');
    return touch(1);
  }
  if (e.data === '$') {
    const m = t.match(/\$([^$\s](?:[^$]*[^$\s])?)$/);
    if (!m || /^[\d.,]+\s/.test(m[1])) return;
    let h;
    try {
      h = tex(m[1], false);
    } catch {
      return;
    }
    e.preventDefault();
    wipe(m[0].length);
    insFx(h);
  }
};
const edOn = (b) => {
  eb = b;
  ek = [st.lm, st.les];
  dirty = 0;
  b.innerHTML = rawOf(st.lm, st.les);
  b.removeAttribute('data-h');
  b.classList.add('edg');
  b.contentEditable = 'true';
  b.spellcheck = false;
  b.setAttribute('role', 'textbox');
  b.setAttribute('aria-multiline', 'true');
  b.setAttribute('aria-label', 'Nội dung bài đọc');
  frz(b);
  was0 = rawOf(st.lm, st.les);
  base = outHTML(b);
  document.execCommand('defaultParagraphSeparator', false, 'p');
  HI = [];
  hp = 0;
  snap();
  say1('Tự lưu khi bạn gõ');
  b.addEventListener('beforeinput', (e) => {
    if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') {
      e.preventDefault();
      return back1(e.inputType === 'historyUndo' ? -1 : 1);
    }
    if (e.inputType === 'insertText') lineKeys(e);
  });
  b.addEventListener('input', () => touch());
  b.addEventListener('keydown', (e) => {
    const c = (e.ctrlKey || e.metaKey) && e.key.toLowerCase();
    if (c === 'z' || c === 'y') {
      e.preventDefault();
      back1(c === 'y' || e.shiftKey ? 1 : -1);
    } else if (c === 's') {
      e.preventDefault();
      touch(1);
    } else if (e.key === 'Tab' && at1('li')) {
      e.preventDefault();
      document.execCommand(e.shiftKey ? 'outdent' : 'indent');
      touch(1);
    }
  });
  b.addEventListener('paste', (e) => {
    const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/')),
      h = e.clipboardData.getData('text/html');
    e.preventDefault();
    if (f && !h.replace(/<img[^>]*>|<!--.*?-->|<\/?(html|body|meta)[^>]*>|\s/gis, '')) {
      fxR = getSelection().getRangeAt(0).cloneRange();
      return addImg(f);
    }
    if (h) {
      const d = document.createElement('template');
      d.innerHTML = h;
      clean(d.content, 1);
      return ins(d.innerHTML);
    }
    const t = e.clipboardData.getData('text/plain');
    if (t.includes('\n'))
      ins(
        t
          .split(/\n{1,}/)
          .map((x) => `<p>${esc(x)}</p>`)
          .join(''),
      );
    else {
      document.execCommand('insertText', false, t);
      touch(1);
    }
  });
};
{
  const m0 = mountNote;
  mountNote = () => {
    eb = null;
    const b = $('article.nt:not(.sdn)');
    if (st.ed && b) return edOn(b);
    m0();
  };
}
/* đổi chế độ mà vẫn ở đúng đoạn đang đọc */
const holdAt = (f) => {
  const s = $('.nsc'),
    T = () => $$('article.nt h4,article.nt p,article.nt li'),
    y0 = s.getBoundingClientRect().top + 130,
    L = T(),
    n = L.find((e) => e.getBoundingClientRect().bottom > y0),
    t = n && n.textContent.replace(EMO, '').slice(0, 60),
    y = n && n.getBoundingClientRect().top;
  f();
  if (!t || (!s.scrollTop && y0 < 0)) return;
  const m = T().find((e) => e.textContent.includes(t));
  const z = $('.nsc');
  if (m && z.scrollTop) z.scrollTop += m.getBoundingClientRect().top - y;
};
Object.assign(A, {
  edt: () => {
    edFlush();
    holdAt(() => {
      st.ed = !st.ed;
      draw(0);
    });
  },
  edorg: () =>
    sheet(
      '<h2>Về bản gốc?</h2><p>Mọi chỗ bạn đã sửa trong bài này sẽ mất.</p><div class="rw"><button class="gh" data-a="shutd">Giữ bản sửa</button><button class="pr" data-a="edorg2">Về bản gốc</button></div>',
    ),
  edorg2: () => {
    const [id, i] = [st.lm, st.les],
      k = key(id, i),
      was = rawOf(id, i);
    dirty = 0;
    shutD();
    keep1(id, i, ORG[k]);
    moveHL(k, was, ORG[k]);
    store();
    draw(0);
  },
  fxok: () => {
    const h = tex($('#fxt').value.trim(), $('#fxd').checked),
      e = fxE;
    shutD();
    if (e) {
      const x = document.createElement('div');
      x.innerHTML = h;
      e.replaceWith(x.firstChild);
      frz(eb);
      return touch(1);
    }
    backR();
    insFx(h);
  },
  fxdel: () => {
    fxE.remove();
    shutD();
    touch(1);
  },
});
