/* Chuyển động nhỏ: chỉ để xác nhận thao tác và cho thấy cái gì từ đâu ra. 150 đến 250 ms. */
const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  SPRING = 'cubic-bezier(0.3, 1.4, 0.5, 1)';
const anim = (el, frames, duration = 200, easing = EASE) => el.animate(frames, { duration, easing });
let from = null; // nút vừa bấm, để sheet mở ra từ đúng chỗ đó

document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest && e.target.closest('[data-a]');
    if (!b) return;
    from = b.getBoundingClientRect();
    const a = b.dataset.a;
    if (a.startsWith('pick:')) return; // chọn đáp án gần như không chuyển động
    // lời giải mở dần từ trên xuống như kéo rèm
    if (a === 'sure' || a === 'guess')
      setTimeout(() => {
        const l = document.querySelector('.log');
        if (l) anim(l, [{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0 0)' }], 250);
      });
    // Sau khi vẽ lại: nút nào vừa được bật thì nhịp một cái, icon hiện dần từ mờ sang rõ
    setTimeout(() => {
      const n = a.startsWith('tkd:0')
        ? [...document.querySelectorAll('.tick[aria-pressed="true"]')].pop()
        : document.querySelector(`[data-a="${CSS.escape(a)}"]`);
      if (!n || !n.matches('.on, [aria-pressed="true"], [aria-checked="true"], [aria-selected="true"]'))
        return;
      anim(
        n,
        [
          { transform: 'scale(1)' },
          { transform: 'scale(0.94)' },
          { transform: 'scale(1.04)' },
          { transform: 'scale(1)' },
        ],
        250,
      );
      const i = n.querySelector('svg');
      if (i)
        anim(i, [
          { opacity: 0, filter: 'blur(4px)', transform: 'scale(0.6)' },
          { opacity: 1, filter: 'blur(0)', transform: 'scale(1)' },
        ]);
    });
  },
  true,
);

/* sheet nở ra từ nút đã bấm */
const dlg = document.getElementById('dlg');
let open = false;
new MutationObserver(() => {
  const now = dlg.classList.contains('on'),
    s = dlg.firstElementChild;
  if (now && !open && s && from) {
    const r = s.getBoundingClientRect(),
      dx = from.left + from.width / 2 - (r.left + r.width / 2),
      dy = from.top + from.height / 2 - (r.top + r.height / 2);
    s.style.animation = 'none';
    anim(
      s,
      [
        { opacity: 0, transform: `translate(${dx}px, ${dy}px) scale(0.3)` },
        { opacity: 1, transform: 'none' },
      ],
      250,
    );
  }
  open = now;
}).observe(dlg, { attributes: true, childList: true });

/* điện thoại: kéo sheet xuống để đóng; kéo quá mép thì co giãn như dây chun */
let y0 = null,
  dy = 0;
dlg.addEventListener(
  'touchstart',
  (e) => {
    const s = dlg.firstElementChild;
    y0 =
      s && s.contains(e.target) && !e.target.closest('input, textarea, select') ? e.touches[0].clientY : null;
    dy = 0;
  },
  { passive: true },
);
dlg.addEventListener(
  'touchmove',
  (e) => {
    if (y0 === null) return;
    const s = dlg.firstElementChild,
      d = e.touches[0].clientY - y0,
      end = s.scrollTop + s.clientHeight >= s.scrollHeight - 1;
    if (!((d > 0 && s.scrollTop <= 0) || (d < 0 && end))) return;
    e.preventDefault();
    dy = d > 0 ? d * 0.7 : -Math.sqrt(-d) * 3;
    s.style.transform = `translateY(${dy}px)`;
  },
  { passive: false },
);
// iOS ngắt cú chạm giữa chừng: trả bảng về chỗ cũ
dlg.addEventListener('touchcancel', () => {
  if (dlg.firstElementChild) dlg.firstElementChild.style.transform = '';
  dy = 0;
});
dlg.addEventListener('touchend', () => {
  const s = dlg.firstElementChild;
  if (!s || !dy) return;
  s.style.transform = '';
  if (dy > 90)
    anim(
      s,
      [{ transform: `translateY(${dy}px)` }, { transform: 'translateY(100%)', opacity: 0 }],
      180,
    ).onfinish = shutD;
  else anim(s, [{ transform: `translateY(${dy}px)` }, { transform: 'none' }], 250, SPRING);
  dy = 0;
});
