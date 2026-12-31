/* ---------- thao tác trên lưới giờ như Google Calendar ----------
   Chạm hay quét ô trống để thêm, kéo để đổi giờ và ngày, kéo cạnh dưới để đổi độ dài, vuốt ngang để đổi ngày.
   Chuột kéo được ngay; cảm ứng phải nhấn giữ, để còn cuộn được trang. */
{
  const H0 = 420,
    H1 = 1440;
  let g = null; // thao tác đang diễn ra
  const snap = (v, n = 15) => Math.round(v / n) * n;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const minAt = (col, y) => {
    const r = col.getBoundingClientRect();
    return clamp(H0 + ((y - r.top) / r.height) * (H1 - H0), H0, H1);
  };
  /* giờ trên khối đổi theo tay, như Google Calendar */
  const label = (el, s, e) => {
    const t = el.querySelector('small');
    if (t) t.textContent = `${hm(s)} tới ${hm(e)}`;
  };
  const end = () => {
    if (!g) return;
    clearTimeout(g.hold);
    if (g.el) {
      g.el.classList.remove('drg');
      g.el.style.transform = '';
      g.el.style.height = g.h; // trả đúng chiều cao trong lưới, không xóa
      if (g.text != null) g.el.querySelector('small').textContent = g.text;
    }
    g.sel?.remove();
    g = null;
  };
  const lift = () => {
    g.on = 1;
    g.el?.classList.add('drg');
  };
  document.addEventListener('pointerdown', (e) => {
    end();
    const col = e.target.closest('.dcl');
    if (!col || e.button > 0) return;
    const el = e.target.closest('.ebk');
    if (el && !el.dataset.k) return; // lịch chỉ đọc: bấm để xem
    g = {
      col,
      el,
      h: el?.style.height,
      text: el?.querySelector('small')?.textContent,
      x: e.clientX,
      y: e.clientY,
      mouse: e.pointerType === 'mouse',
      rz: !!e.target.closest('.rz'),
    };
    if (!g.mouse && el)
      g.hold = setTimeout(() => {
        lift();
        navigator.vibrate?.(10);
      }, 300);
  });
  document.addEventListener('pointermove', (e) => {
    if (!g) return;
    const dx = e.clientX - g.x,
      dy = e.clientY - g.y;
    if (!g.on) {
      if (Math.hypot(dx, dy) < (g.mouse ? 5 : 8)) return;
      if (!g.mouse) {
        if (!g.el && Math.abs(dx) > 2 * Math.abs(dy)) g.swipe = 1;
        else end(); // đang cuộn trang
        return;
      }
      lift();
    }
    const perMin = g.col.getBoundingClientRect().height / (H1 - H0);
    if (!g.el) {
      const a = snap(minAt(g.col, g.y)),
        b = snap(minAt(g.col, e.clientY));
      g.to = { d: g.col.dataset.d, s: Math.min(a, b), e: Math.max(a, b, Math.min(a, b) + 15) };
      g.sel ||= g.col.appendChild(Object.assign(document.createElement('i'), { className: 'sel1' }));
      g.sel.style.top = `${(g.to.s - H0) * perMin}px`;
      g.sel.style.height = `${(g.to.e - g.to.s) * perMin}px`;
      g.sel.textContent = `${hm(g.to.s)} tới ${hm(g.to.e)}`;
      return;
    }
    const s = +g.el.dataset.s,
      len = +g.el.dataset.e - s;
    if (g.rz) {
      const b = clamp(snap(s + len + dy / perMin), s + 15, H1);
      g.to = { d: g.col.dataset.d, s, e: b };
      g.el.style.height = `${(b - s) * perMin}px`;
      label(g.el, s, b);
      return;
    }
    const col =
        [...g.col.parentElement.querySelectorAll('.dcl')].find((c) => {
          const r = c.getBoundingClientRect();
          return e.clientX >= r.left && e.clientX < r.right;
        }) || g.col,
      a = clamp(snap(s + dy / perMin), H0, H1 - len),
      cx = col.getBoundingClientRect().left - g.col.getBoundingClientRect().left;
    g.to = { d: col.dataset.d, s: a, e: a + len };
    g.el.style.transform = `translate(${cx}px, ${(a - s) * perMin}px)`;
    label(g.el, a, a + len);
  });
  document.addEventListener(
    'touchmove',
    (e) => {
      if (g?.on) e.preventDefault();
    },
    { passive: false },
  );
  document.addEventListener('pointerup', (e) => {
    if (!g) return;
    const { el, col, on, to, swipe, x, y } = g;
    end();
    if (swipe) return Math.abs(e.clientX - x) > 60 && keoSwipe(e.clientX < x ? 1 : -1);
    if (on) {
      // chặn cú bấm đi kèm sau khi thả
      const stop = (c) => {
        c.stopPropagation();
        c.preventDefault();
      };
      addEventListener('click', stop, { capture: true, once: true });
      setTimeout(() => removeEventListener('click', stop, true), 50);
      if (!to || !col.isConnected) return;
      return el ? keoMove(el, to.d, to.s, to.e) : keoNew(to.d, to.s, to.e);
    }
  });
  /* chạm ô trống: dùng click, để cú bấm không lọt vào hộp vừa mở */
  document.addEventListener('click', (e) => {
    const col = e.target.closest('.dcl');
    if (!col || e.target.closest('[data-a]')) return;
    const y = e.clientY;
    // ô trên điện thoại thấp hơn ngón tay: chạm sát một sự kiện thì mở sự kiện đó
    const near = [...col.querySelectorAll('.ebk')].find((b) => {
      const r = b.getBoundingClientRect();
      return Math.abs(y - (r.top + r.height / 2)) <= Math.max(16, r.height / 2);
    });
    if (near && !wide()) return near.click();
    const s = Math.min(snap(minAt(col, y) - 14, 30), H1 - 60);
    keoNew(col.dataset.d, s, s + 60);
  });
  document.addEventListener('pointercancel', end);
}
