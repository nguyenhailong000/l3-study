// Biểu đồ, hình và công thức trong note: căn giữa, phóng to, độ tương phản.
import { $, $$ } from './dom.js';
import { BODIES } from './state.js';

function figs(box) {
  $$('svg[viewBox]', box).forEach((v) => {
    const w = v.viewBox.baseVal.width || 680;
    let f = v.parentElement;
    if (f.tagName !== 'DIV' || f.classList.contains('note')) {
      f = document.createElement('div');
      v.replaceWith(f);
      f.append(v);
    }
    f.classList.add('fig', 'chart');
    f.style.setProperty('--w', (w / 11.5).toFixed(1));
    const c = document.createElement('div');
    c.className = 'sc';
    v.replaceWith(c);
    c.append(v);
  });
  $$('.note img', box).forEach((i) => {
    const w = +i.getAttribute('width') || 600,
      f = document.createElement('span');
    f.className = 'fig';
    f.style.setProperty('--w', (w / 11.5).toFixed(1));
    const p = i.parentElement;
    let cap = i.previousSibling;
    while (cap && cap.nodeType === 3 && !cap.textContent.trim()) cap = cap.previousSibling;
    if (
      p.tagName === 'P' &&
      cap &&
      cap.nodeName === 'STRONG' &&
      p.firstElementChild === cap &&
      !(cap.previousSibling && cap.previousSibling.textContent.trim())
    ) {
      cap.style.display = 'block';
      cap.classList.add('cap');
    }
    i.replaceWith(f);
    f.append(i);
    i.style.width = '100%';
  });
}

document.addEventListener('click', (e) => {
  const z = $('#zoom');
  if (z.classList.contains('on')) {
    if (e.target.closest('#zoom')) {
      z.classList.remove('on');
      z.innerHTML = '';
    }
    return;
  }
  const f = e.target.closest('.fig');
  if (!f || String(getSelection())) return;
  const d = document.createElement('div');
  [...f.children].forEach((c) => d.append(c.cloneNode(true)));
  z.replaceChildren(d);
  z.classList.add('on');
  z.scrollTop = 0;
});
/* tìm trong một nhóm khối, tính cả chính khối đó */
const find = (roots, sel) =>
  roots.flatMap((r) => [...(r.matches && r.matches(sel) ? [r] : []), ...r.querySelectorAll(sel)]);

/* Chữ nằm trên thanh màu phải đủ tương phản ở cả nền sáng và tối.
   Đo hết mọi biểu đồ rồi mới đổi màu: xen kẽ đo và đổi sẽ bắt trình duyệt dàn trang lại từng chữ. */
const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
const lum = (c) => {
  const v = c.map((x) => {
    x /= 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const ratio = (a, b) => {
  a = lum(a);
  b = lum(b);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};
export function contrast(roots = [document]) {
  find(roots, '.fig.chart svg text[data-f]').forEach((t) => (t.style.fill = t.dataset.f));
  const set = [];
  find(roots, '.fig.chart svg').forEach((v) => {
    const rects = [...v.querySelectorAll('rect')]
      .map((e) => ({ e, s: getComputedStyle(e) }))
      .filter((r) => r.s.fill !== 'none')
      .map(({ e, s }) => {
        const c = rgb(s.fill);
        return { e, b: e.getBBox(), c, a: (c[3] ?? 1) * s.fillOpacity * s.opacity };
      });
    if (!rects.length) return;
    const bg = rgb(getComputedStyle(v.closest('.fig')).backgroundColor).slice(0, 3);
    v.querySelectorAll('text').forEach((t) => {
      const b = t.getBBox(),
        x = b.x + b.width / 2,
        y = b.y + b.height / 2;
      let under = bg,
        hit = false;
      for (const { e, b: r, c, a } of rects)
        if (
          a &&
          x > r.x &&
          x < r.x + r.width &&
          y > r.y &&
          y < r.y + r.height &&
          e.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING
        ) {
          hit = true;
          under = under.map((q, i) => q * (1 - a) + c[i] * a);
        }
      if (hit && ratio(rgb(getComputedStyle(t).fill).slice(0, 3), under) < 3)
        set.push([t, ratio([255, 255, 255], under) >= 3 ? '#fff' : '#0a1a30']);
    });
  });
  for (const [t, c] of set) {
    t.dataset.f = t.style.fill || t.getAttribute('fill') || 'currentColor';
    t.style.fill = c;
  }
}

/* Công thức dài hơn màn hình điện thoại: thu nhỏ vừa phải, còn dài thì cho kéo ngang */
function fitMath(roots) {
  const wide = find(roots, '.note math').filter((m) => {
    if (m.closest('td,th')) return false;
    const edge = m.closest('li,p,blockquote,.note').getBoundingClientRect().right + 1;
    return [m, ...m.querySelectorAll('*')].some((e) => e.getBoundingClientRect().right > edge);
  });
  const wraps = wide.map((m) => {
    const w = document.createElement('span');
    w.className = 'mw';
    m.replaceWith(w);
    w.append(m);
    return w;
  });
  const more = (w) => w.scrollLeft + w.clientWidth < w.scrollWidth - 2;
  const mark = (w, on) => w.classList.toggle('more', on);
  const scale = wraps.map((w) => w.clientWidth / w.scrollWidth);
  wraps.forEach((w, i) => {
    if (scale[i] < 1) w.style.fontSize = Math.max(0.72, scale[i] * 0.98) + 'em';
  });
  const cut = wraps.map(more);
  wraps.forEach((w, i) => {
    mark(w, cut[i]);
    w.addEventListener('scroll', () => mark(w, more(w)), { passive: true });
  });
}

/* Hình nằm trong bullet bị thụt lề: kéo về giữa note */
function centre(roots, note) {
  const N = note.getBoundingClientRect();
  const figs = find(roots, '.note li .fig').map((f) => [f, f.getBoundingClientRect()]);
  figs.forEach(([f, r]) => {
    f.style.position = 'relative';
    f.style.left = (N.left + N.right - r.left - r.right) / 2 + 'px';
  });
}

/* Vẽ một note. Dàn trang cả note một lần làm điện thoại khựng lại, nên chỉ dàn phần đầu ngay,
   phần sau làm dần từng nhóm khối trong lúc người đọc đang xem.
   Trả về hàm upTo(el): dàn xong tới el, cần gọi trước khi cuộn tới một mục. */
const STEP = 12;
export function fill(box, id) {
  const html = BODIES[id] ?? '<p>Không đọc được note này trên máy. Hãy nạp lại file dữ liệu ở Profile.</p>';
  box.innerHTML = `<div class="note">${html}</div>`;
  figs(box);
  const note = box.firstChild,
    blocks = [...note.children];
  blocks.forEach((b) => b.classList.add('wait'));
  let done = 0;
  const layout = (n) => {
    const part = blocks.slice(done, done + n);
    done += part.length;
    part.forEach((b) => b.classList.remove('wait'));
    contrast(part);
    centre(part, note);
    if (innerWidth <= 900) fitMath(part);
  };
  const rest = () => {
    if (done >= blocks.length || !note.isConnected) return;
    layout(STEP);
    setTimeout(rest);
  };
  layout(STEP);
  requestAnimationFrame(() => setTimeout(rest));
  return (el) => {
    const k = blocks.findIndex((b) => b.contains(el));
    if (k + STEP >= done) layout(k + STEP + 1 - done);
  };
}
