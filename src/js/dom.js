// Hàm nhỏ dùng khắp nơi: tìm phần tử, vẽ một trang, hiện thông báo.

export const $ = (s) => document.querySelector(s),
  $$ = (s, r = document) => r.querySelectorAll(s),
  main = $('#main');
export const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const small = () => innerWidth <= 700;
export const toast = (t, ms = 5000) => {
  const d = document.createElement('div');
  d.textContent = t;
  $('#toast').append(d);
  setTimeout(() => {
    d.classList.add('out');
    setTimeout(() => d.remove(), 220);
  }, ms);
};
const stag = (r) => {
  r.classList.add('in');
  [r, ...$$('.grid,.wk', r)].forEach((g) =>
    [...g.children].forEach((c, i) => {
      c.style.setProperty('--n', i);
      const x = c.querySelector && c.querySelector('.c i');
      if (x) x.style.setProperty('--n', i);
    }),
  );
};
export const page = (h, still) => {
  main.innerHTML = `<div class="wrap">${h}</div>`;
  if (!still) stag(main.firstChild);
};
