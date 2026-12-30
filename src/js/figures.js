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
/* text drawn on a coloured bar keeps enough contrast in both themes */
export function contrast(box = document) {
  const P = (s) => (s.match(/[\d.]+/g) || []).map(Number),
    L = (c) => {
      const v = c.map((x) => {
        x /= 255;
        return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
    },
    R = (a, b) => {
      a = L(a);
      b = L(b);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    };
  $$('.fig.chart svg', box).forEach((v) => {
    const bg = P(getComputedStyle(v.closest('.fig')).backgroundColor).slice(0, 3),
      rs = [...v.querySelectorAll('rect')]
        .map((e) => ({ e, b: e.getBBox(), s: getComputedStyle(e) }))
        .filter((r) => r.s.fill !== 'none');
    if (!rs.length) return;
    v.querySelectorAll('text').forEach((t) => {
      if (t.dataset.f) t.style.fill = t.dataset.f;
      const b = t.getBBox(),
        x = b.x + b.width / 2,
        y = b.y + b.height / 2;
      let u = bg,
        hit = 0;
      for (const r of rs)
        if (
          x > r.b.x &&
          x < r.b.x + r.b.width &&
          y > r.b.y &&
          y < r.b.y + r.b.height &&
          r.e.compareDocumentPosition(t) & 4
        ) {
          const p = P(r.s.fill),
            a = (p[3] ?? 1) * r.s.fillOpacity * r.s.opacity;
          if (a) {
            hit = 1;
            u = u.map((q, i) => q * (1 - a) + p[i] * a);
          }
        }
      if (!hit || R(P(getComputedStyle(t).fill).slice(0, 3), u) >= 3) return;
      t.dataset.f = t.style.fill || t.getAttribute('fill') || 'currentColor';
      t.style.fill = R([255, 255, 255], u) >= 3 ? '#fff' : '#0a1a30';
    });
  });
}

export function fill(box, id) {
  box.innerHTML = `<div class="note">${BODIES[id] || ''}</div>`;
  figs(box);
  contrast(box);
  const N = $('.note', box).getBoundingClientRect();
  $$('.note li .fig', box).forEach((f) => {
    const r = f.getBoundingClientRect();
    f.style.position = 'relative';
    f.style.left = (N.left + N.right - r.left - r.right) / 2 + 'px';
  });
  if (innerWidth <= 900)
    $$('.note math', box).forEach((m) => {
      const h = m.closest('td,th,li,p,blockquote,.note');
      if (
        m.closest('td,th') ||
        Math.max(...[m, ...m.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right)) <=
          h.getBoundingClientRect().right + 1
      )
        return;
      const w = document.createElement('span');
      w.className = 'mw';
      m.replaceWith(w);
      w.append(m);
      const k = w.clientWidth / w.scrollWidth;
      if (k < 1) w.style.fontSize = Math.max(0.72, k * 0.98) + 'em';
      const e = () => w.classList.toggle('more', w.scrollLeft + w.clientWidth < w.scrollWidth - 2);
      e();
      w.addEventListener('scroll', e, { passive: true });
    });
}
