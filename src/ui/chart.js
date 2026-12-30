/* ---------- tuongtac.js: hình tự vẽ theo bước, dừng lại hỏi, thanh kéo, nhắc lại bài cũ ----------
   Gắn vào note qua charts(box, id). Mỗi hình khai báo trong SCN[tên] (file canh.js), tên trùng data-play trong note.
   Hình không có SCN nhưng có data-step thì tự chạy theo các bước ghi sẵn. */
Object.assign(I, {
  pause: 'M8 5v14M16 5v14',
  ask: 'M9 9a3 3 0 1 1 4 2.800c-.8.4-1 .9-1 1.700M12 17v.500',
  rec: 'M4 12a8 8 0 1 0 3-6.200M4 4v4h4M12 8v4l3 2',
  chat: 'M4 5h16v11H9l-5 4z',
  big: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
});
const SCN = {},
  TTM = new Map(),
  TTX = {}; // hình và câu hỏi của từng bài nằm trong dữ liệu riêng
const TS = { fast: 1, ask: true };
const rng = (r, k) =>
  r.split(',').some((p) => {
    const [a, b] = p.split('-');
    return b === undefined ? k === +a : k >= +a && (b === '' || k <= +b);
  });
const md1 = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const p1 = (v, d = 2) =>
  (Math.round(v * 10 ** d) / 10 ** d)
    .toFixed(d)
    .replace(/(\.\d*?)0+$/, '$1')
    .replace(/\.$/, '')
    .replace(/^-0$/, '0');
/* dụng cụ vẽ */
const tx = (x, y, t, c = '', a = 'middle', at = '') =>
  `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}" ${at}>${t}</text>`;
const gg = (s, f, d, h, at = '') => `<g data-s="${s}" data-f="${f}" style="--d:${d}s" ${at}>${h}</g>`;
const HAIR = [
  'M-11 3C-12-9-5-12 1-11 8-11 12-6 11 3 8-3 2-4-4-4-8-3-10-1-11 3Z',
  'M-12 12C-15-6-7-12 0-12S15-6 12 12C10 6 10 0 6-4 0-2-6-3-8-2-10 3-10 7-12 12Z',
  'M-11 2C-11-5-8-9-3-10-5-5-8-2-11 2ZM11 2C11-5 8-9 3-10 5-5 8-2 11 2Z',
];
const who = (x, y, c, h = 0, m = 'M-4 8q4 4 8 0', s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})" class="who"><path d="M-19 42C-19 25-11 18 0 18S19 25 19 42Z" fill="${c}"/><path d="M-5 18l5 7 5-7z" fill="#fff"/><circle cy="3" r="11.500" fill="#eebf98"/><path d="${HAIR[h]}" fill="#4b3a33"/><circle cx="-4" cy="3.500" r="1.400" fill="#2b2230"/><circle cx="4" cy="3.500" r="1.400" fill="#2b2230"/><path d="${m}" fill="none" stroke="#2b2230" stroke-width="1.500" stroke-linecap="round"/></g>`;
const say = (x, y, w, L, tail = 14) =>
  `<g class="say"><path d="M${x + 10} ${y}H${x + w - 10}q10 0 10 10V${y + 8 + L.length * 18}q0 10-10 10H${x + 10}q-10 0-10-10v-${L.length * 18 - 22 > 4 ? L.length * 18 - 22 : 4}l-9 4 9-${tail}V${y + 10}q0-10 10-10Z"/>${L.map((t, i) => tx(x + w / 2, y + 22 + i * 18, t, 'ts')).join('')}</g>`;

/* note có sẵn data-step: đổi thành cảnh */
const autoScn = (f) => {
  const v = $('svg', f),
    G = $$('[data-step]', v);
  if (!G.length) return null;
  const n = Math.max(...G.map((g) => +g.dataset.step)),
    c = [];
  for (let i = 1; i <= n; i++) {
    const g = G.find((x) => +x.dataset.step === i && x.dataset.cap);
    c.push({ c: g ? g.dataset.cap : '' });
  }
  if (c.some((x) => !x.c)) return null;
  const w = v.cloneNode(true);
  $$('text', w).forEach((t) => (t.style.fontSize = ''));
  $$('[data-step]', w).forEach((g) => {
    g.dataset.s = g.dataset.only ? g.dataset.step : `${g.dataset.step}-`;
    g.dataset.f = [...g.children].every(
      (e) =>
        e.tagName === 'path' &&
        /none/.test(e.getAttribute('fill') + e.style.fill) &&
        !e.style.strokeDasharray &&
        !e.getAttribute('stroke-dasharray'),
    )
      ? 'draw'
      : 'fade';
  });
  const h = [...f.children].filter((e) => !e.matches('figure')),
    X = TTX[h[0] ? h[0].textContent.trim() : ''] || {};
  let s0;
  if (X.q) {
    const k = X.q.at;
    $$('[data-s]', w).forEach((g) => {
      const [x, y] = g.dataset.s.split('-');
      const sh = (v) => (+v >= k ? +v + 1 : +v);
      g.dataset.s = y === undefined ? String(sh(x)) : `${sh(x)}-`;
    });
    c.splice(k - 1, 0, { ask: X.q.ask, o: X.q.o, a: X.q.a, y: X.q.y, back: k - 1 });
  }
  if (X.sim) {
    c.push({ c: X.sim.c, sl: X.sim.sl, out: X.sim.out });
    s0 = X.sim.s0;
  }
  return {
    s0,
    t: h[0] ? h[0].textContent : '',
    n: h[1] ? h[1].textContent : '',
    vb: v.getAttribute('viewBox'),
    auto: v,
    svg: () => w.innerHTML,
    steps: c,
  };
};

function ttMount(host, id, name, sc) {
  const K = `${id}:${name}`,
    m = TTM.get(K) || { k: 1, no: {}, ok: {}, val: {} };
  TTM.set(K, m);
  const N = sc.steps.length,
    el = document.createElement('section');
  el.className = 'tt';
  el.tabIndex = -1;
  el.setAttribute('aria-label', sc.t);
  el.innerHTML = `<header><b>${esc(sc.t)}</b>${sc.src ? `<small>${sc.src}</small>` : ''}</header><div class="tts"><svg viewBox="${sc.vb || '0 0 480 400'}" role="img" aria-label="${esc(sc.t)}">${sc.svg()}</svg></div><div class="ttc" aria-live="polite"></div>
  <div class="ttb"><button class="ttp" data-t="play"></button><button data-t="prev" aria-label="Bước trước">${ic('back')}</button><button data-t="next" aria-label="Bước sau">${ic('go')}</button><div class="ttk">${sc.steps.map((s, i) => `<button data-t="to" data-i="${i + 1}" class="${s.ask ? 'tq' : ''}${s.sl || s.tap ? ' ty' : ''}" aria-label="Bước ${i + 1}${s.ask ? ', câu hỏi' : ''}"><i></i>${s.ask ? '<b>?</b>' : ''}</button>`).join('')}</div><button data-t="fast" class="ttx"></button><button data-t="big" aria-label="Phóng to">${ic('big')}</button></div><div class="ttr"></div>${sc.n ? `<p class="ttn">${esc(sc.n)}</p>` : ''}`;
  if (sc.auto) el.classList.add('au');
  host.replaceWith(el);
  const v = $('.tts svg', el),
    C = $('.ttc', el),
    E = $$('[data-s]', v),
    W = $$('[data-w]', v),
    at = {};
  $$('[data-i]', v).forEach((e) => (at[e.dataset.i] = e));
  if (!wide() && sc.auto) {
    const T = $$('text', v),
      o = T.map((t) => parseFloat(getComputedStyle(t).fontSize) || 13);
    bigText(v);
    T.forEach((t, i) => {
      const n = parseFloat(t.style.fontSize);
      if (n > o[i] * 1.25) t.style.fontSize = o[i] * 1.25 + 'px';
    });
  }
  $$('[data-f=draw]', v).forEach((g) => $$('path,line', g).forEach((p) => p.setAttribute('pathLength', 1)));
  const set = (i, a) => {
    const e = at[i];
    if (!e) return;
    for (const k in a) k === 'text' ? (e.textContent = a[k]) : e.setAttribute(k, a[k]);
  };
  let cur = null,
    raf = 0,
    tm = 0,
    on = false,
    seen = false,
    qn = -1;
  const goal = () => {
    let s = { ...sc.s0 };
    for (let i = 0; i < m.k; i++) {
      const x = sc.steps[i];
      if (x.s) s = { ...s, ...x.s };
    }
    const x = sc.steps[m.k - 1];
    if (x.ask && m.no[m.k] !== undefined && x.ws && x.ws[m.no[m.k]]) s = { ...s, ...x.ws[m.no[m.k]] };
    if (x.sl || x.tap) s = { ...s, ...m.val };
    return s;
  };
  const live = (now) => {
    if (!sc.live) return;
    const g = goal();
    cancelAnimationFrame(raf);
    if (!cur || now) {
      cur = { ...g };
      sc.live(cur, set, m.k);
      return;
    }
    const a = { ...cur },
      t0 = performance.now(),
      D = 800 / TS.fast;
    const f = (t) => {
      const p = Math.min(1, (t - t0) / D),
        e = p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2;
      for (const k in g)
        cur[k] = typeof g[k] === 'number' && typeof a[k] === 'number' ? a[k] + (g[k] - a[k]) * e : g[k];
      sc.live(cur, set, m.k);
      if (p < 1 && el.isConnected) raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  };
  const wait = (x) => {
    const c = x.c || '';
    let d = 0;
    E.forEach((e) => {
      if (rng(e.dataset.s, m.k) && !rng(e.dataset.s, m.k - 1))
        d = Math.max(d, parseFloat(e.style.getPropertyValue('--d')) || 0);
    });
    return Math.max(2600, c.split(/\s+/).length * 270 + 900, d * 1000 + 1800) / TS.fast;
  };
  const stop = () => {
    on = false;
    clearTimeout(tm);
    btn();
  };
  const btn = () => {
    const b = $('.ttp', el),
      end = m.k === N && !sc.steps[N - 1].ask;
    b.innerHTML =
      ic(on ? 'pause' : end ? 'redo' : 'play') +
      `<span>${on ? 'Dừng' : end ? 'Xem lại' : m.k > 1 ? 'Tiếp' : 'Phát'}</span>`;
    b.classList.toggle('pul', !on && m.k === 1);
    $('.ttx', el).textContent = `${TS.fast === 1 ? '1' : '1,5'}×`;
    $('.ttx', el).setAttribute('aria-label', 'Tốc độ');
  };
  const go = () => {
    clearTimeout(tm);
    if (!on) return;
    const x = sc.steps[m.k - 1];
    if (x.ask && m.ok[m.k] === undefined) return stop();
    if (m.k === N) return stop();
    tm = setTimeout(
      () => {
        if (!el.isConnected) return;
        m.k++;
        paint();
        go();
      },
      x.ask ? 900 : wait(x),
    );
  };
  const openTo = (k) => {
    let q = sc.steps.findIndex((x, i) => x.ask && i + 1 < k && m.ok[i + 1] === undefined);
    return q < 0 ? k : q + 1;
  }; // không nhảy qua câu hỏi chưa trả lời
  const cap = () => {
    const x = sc.steps[m.k - 1],
      w = m.no[m.k],
      ok = m.ok[m.k] !== undefined;
    if (x.ask)
      C.innerHTML = `<div class="ttq"><p><b>${ic('ask')}${md1(x.ask)}</b></p><div class="tto">${x.o.map((o, i) => `<button data-t="pick" data-i="${i}" class="${ok && i === x.a ? 'ok' : w === i ? 'no' : ''}" ${ok ? 'disabled' : ''}><i>${ok && i === x.a ? ic('ok') : w === i ? ic('x') : 'ABC'[i]}</i><span>${md1(o)}</span></button>`).join('')}</div>${w !== undefined || ok ? `<div class="ttw ${ok ? 'ok' : 'no'}"><p>${md1(x.y[ok ? x.a : w])}</p>${ok ? '<button class="pr" data-t="next">Xem tiếp</button>' : `${x.back ? `<button class="gh" data-t="re" data-i="${x.back}">${ic('rec')}Xem lại đoạn đã bỏ lỡ</button>` : ''}`}</div>` : ''}</div>`;
    else
      C.innerHTML = `<p>${md1(x.c)}</p>${x.sl ? `<div class="ttl">${x.sl.map((l) => `<label><span>${l.l}</span><input type="range" min="${l.a}" max="${l.b}" step="${l.d}" value="${goal()[l.k]}" data-k="${l.k}" aria-label="${l.l}"><output>${l.f ? l.f(goal()[l.k]) : p1(goal()[l.k]) + '%'}</output></label>`).join('')}</div>` : ''}${x.out ? '<p class="ttu"></p>' : ''}${x.sl || x.tap ? '<button class="gh tt0" data-t="zero">Về số ban đầu</button>' : ''}`;
    if (x.out) $('.ttu', C).innerHTML = md1(x.out(goal()));
  };
  const refs = () => {
    const x = sc.steps[m.k - 1],
      R = $('.ttr', el),
      b = noteHTML(id);
    const rc = (x.r || [])
        .map(([n, t, l]) => {
          const o = l || id,
            h = (l ? noteHTML(l) : b).match(new RegExp(`<h4 id="([^"]+)">${n.replace('.', '\\.')}\\.`));
          return h
            ? `<button data-t="rec" data-l="${o}" data-i="${h[1]}">${ic('rec')}<span>${t}</span></button>`
            : '';
        })
        .join(''),
      hq =
        x.ask && m.ok[m.k] === undefined
          ? ''
          : (x.h || [])
              .map(
                ([q], i) =>
                  `<button data-t="hq" data-i="${i}" aria-expanded="${qn === i}">${ic('chat')}<span>${q}</span></button>`,
              )
              .join('');
    R.innerHTML = `${rc ? `<div><small>Nhắc lại</small>${rc}</div>` : ''}${hq ? `<div><small>Hỏi về đoạn này</small>${hq}</div>` : ''}${qn >= 0 && x.h && x.h[qn] ? `<div class="tth"><p>${md1(x.h[qn][1])}</p></div>` : ''}`;
  };
  const paint = (now) => {
    const x = sc.steps[m.k - 1],
      w = x.ask && m.ok[m.k] === undefined ? m.no[m.k] : undefined;
    el.style.setProperty('--sp', TS.fast);
    el.classList.toggle('now', !!now);
    E.forEach((e) => {
      e.classList.toggle('on', seen && rng(e.dataset.s, m.k));
      if (e.dataset.dim) e.classList.toggle('dim', rng(e.dataset.dim, m.k));
      if (e.dataset.mv) {
        let t = '0,0';
        e.dataset.mv.split(';').forEach((p) => {
          const [a, b] = p.split(':');
          if (m.k >= +a) t = b;
        });
        const [a, b] = t.split(',');
        e.style.setProperty('--mx', a + 'px');
        e.style.setProperty('--my', b + 'px');
      }
    });
    W.forEach((e) => e.classList.toggle('on', e.dataset.w === `${m.k}:${w}`));
    el.classList.toggle('terr', w !== undefined);
    $$('.ttk button', el).forEach((b, i) => {
      b.classList.toggle('tdn', i + 1 < m.k);
      b.classList.toggle('tcu', i + 1 === m.k);
      b.classList.toggle('tgd', m.ok[i + 1] !== undefined);
    });
    $('[data-t=prev]', el).disabled = m.k === 1;
    $('[data-t=next]', el).disabled = m.k === N || (x.ask && m.ok[m.k] === undefined);
    $('.ttp', el).disabled = !!x.ask && m.ok[m.k] === undefined;
    cap();
    refs();
    btn();
    live(now);
  };
  const to = (k) => {
    qn = -1;
    m.k = openTo(Math.max(1, Math.min(N, k)));
    paint();
  };
  const act = {
    play: () => {
      if (on) return stop();
      if (m.k === N && !sc.steps[N - 1].ask) {
        m.k = 1;
        seen = false;
        paint(true);
        void v.getBoundingClientRect();
        seen = true;
        paint();
      } else if (sc.steps[m.k - 1].ask ? m.ok[m.k] !== undefined : seen) {
        if (m.k < N) m.k++;
        paint();
      }
      qn = -1;
      on = true;
      btn();
      go();
    },
    prev: () => {
      stop();
      to(m.k - 1);
    },
    next: () => {
      const w = sc.steps[m.k - 1].ask;
      stop();
      to(m.k + 1);
      if (w && m.k < N) {
        on = true;
        btn();
        go();
      }
    },
    to: (i) => {
      stop();
      to(+i);
    },
    re: (i) => {
      stop();
      delete m.no[m.k];
      to(+i);
      on = true;
      btn();
      go();
    },
    fast: () => {
      TS.fast = TS.fast === 1 ? 1.5 : 1;
      el.style.setProperty('--sp', TS.fast);
      btn();
      if (on) go();
    },
    zero: () => {
      m.val = {};
      cap();
      live();
    },
    pick: (i) => {
      i = +i;
      const x = sc.steps[m.k - 1];
      if (i === x.a) {
        m.ok[m.k] = i;
        delete m.no[m.k];
      } else m.no[m.k] = i;
      paint();
    },
    hq: (i) => {
      stop();
      qn = qn === +i ? -1 : +i;
      refs();
    },
    rec: (i, b) => {
      stop();
      sideOpen(b.dataset.l, i);
      const f = $('#sd footer button');
      if (f) f.textContent = 'Quay lại hình đang xem';
    },
    big: () => {
      el.classList.toggle('full');
      const f = el.classList.contains('full');
      $('[data-t=big]', el).setAttribute('aria-label', f ? 'Thu nhỏ' : 'Phóng to');
      $('[data-t=big]', el).innerHTML = ic(f ? 'x' : 'big');
      if (f) el.focus({ preventScroll: true });
    },
  };
  el.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-t]');
    if (b && !b.disabled) act[b.dataset.t](b.dataset.i, b);
    else {
      const x = sc.steps[m.k - 1],
        g = e.target.closest('[data-tap]');
      if (x.tap && g) {
        m.val = x.tap(goal(), +g.dataset.tap);
        cap();
        live();
      }
    }
  });
  const bar = (k, val) => {
    m.val[k] = val;
    cancelAnimationFrame(raf);
    cur = goal();
    sc.live && sc.live(cur, set, m.k);
    $$('.ttl output', C).forEach((o, i) => {
      const l = sc.steps[m.k - 1].sl[i];
      o.textContent = l.f ? l.f(cur[l.k]) : p1(cur[l.k]) + '%';
    });
    const u = $('.ttu', C);
    if (u) u.innerHTML = md1(sc.steps[m.k - 1].out(cur));
  };
  el.addEventListener('input', (e) => {
    if (e.target.dataset.k) bar(e.target.dataset.k, +e.target.value);
  });
  if (sc.drag) {
    let d = false;
    const mv = (e) => {
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(v.getScreenCTM().inverse()),
        r = sc.drag(p.x, p.y);
      if (!r) return;
      bar(r[0], r[1]);
      const i = $(`input[data-k=${r[0]}]`, C);
      if (i) i.value = r[1];
    };
    const ok = () => !!sc.steps[m.k - 1].sl;
    v.addEventListener('pointerdown', (e) => {
      if (!ok()) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(v.getScreenCTM().inverse());
      if (!sc.drag(p.x, p.y)) return;
      d = true;
      v.setPointerCapture(e.pointerId);
      mv(e);
    });
    v.addEventListener('pointermove', (e) => {
      if (d) mv(e);
    });
    ['pointerup', 'pointercancel'].forEach((t) => v.addEventListener(t, () => (d = false)));
  }
  el.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight' && !$('[data-t=next]', el).disabled) act.next();
    else if (e.key === 'ArrowLeft') act.prev();
    else if (e.key === 'Escape' && el.classList.contains('full')) act.big();
    else return;
    e.preventDefault();
    e.stopPropagation();
  });
  paint(true);
  new IntersectionObserver(
    (r, o) => {
      if (r[0].isIntersecting) {
        o.disconnect();
        seen = true;
        paint();
      }
    },
    { threshold: 0.35 },
  ).observe($('.tts', el));
  el._tt = { m, to, act, sc, paint };
}

/* câu hỏi kiểm tra viết trong note: > [!question]- ... */
const ttQuiz = (b) => {
  const L = $$('li', b);
  let h = $('p', b).textContent.replace('[!question]-', '').trim();
  const m = h.match(/^(Đoán trước|Kiểm tra):\s*(.*)$/s);
  if (!L.length) return;
  const o = L.map((l) => {
    const t = l.textContent.trim(),
      [a, w] = t.replace(/^\[[x ]\]\s*[A-C]\.\s*/, '').split(' :: ');
    return { a, w: w || '', ok: /^\[x\]/.test(t) };
  });
  const d = document.createElement('section');
  d.className = 'tt tqz';
  let p = -1;
  const wd = (s) =>
    esc(s).replace(/\(xem (\d+\.\d+)\)/g, (_, n) => {
      const g = noteHTML(st.lm).match(new RegExp(`<h4 id="([^"]+)">${n.replace('.', '\\.')}\\.`));
      return g ? `<button class="tlk" data-r="${g[1]}">xem lại phần ${n}</button>` : `(xem ${n})`;
    });
  const f = () => {
    const done = p >= 0 && o[p].ok;
    d.innerHTML = `<div class="ttq"><small>${m ? m[1] : 'Kiểm tra'}</small><p><b>${esc(m ? m[2] : h)}</b></p><div class="tto">${o.map((x, i) => `<button data-i="${i}" class="${done && x.ok ? 'ok' : p === i ? 'no' : ''}" ${done ? 'disabled' : ''}><i>${done && x.ok ? ic('ok') : p === i ? ic('x') : 'ABC'[i]}</i><span>${esc(x.a)}</span></button>`).join('')}</div>${p >= 0 ? `<div class="ttw ${done ? 'ok' : 'no'}"><p>${wd(o[p].w)}</p></div>` : ''}</div>`;
  };
  d.addEventListener('click', (e) => {
    const r = e.target.closest('[data-r]');
    if (r) {
      sideOpen(st.lm, r.dataset.r);
      const b2 = $('#sd footer button');
      if (b2) b2.textContent = 'Quay lại câu hỏi';
      return;
    }
    const x = e.target.closest('[data-i]');
    if (x && !x.disabled) {
      p = +x.dataset.i;
      f();
    }
  });
  f();
  b.replaceWith(d);
};

const charts = (b, id) => {
  $$('blockquote', b)
    .filter((q) => q.textContent.trim().startsWith('[!question]'))
    .forEach(ttQuiz);
  $$(':scope>p', b)
    .filter((p) => p.textContent.startsWith('➡️ Bài tiếp theo'))
    .forEach((p) => p.remove());
  if (b.classList.contains('sdn')) return; // khung ôn lại: để hình đầy đủ, đọc nhanh rồi quay về
  $$('.fh', b).forEach((f, i) => {
    const n = f.dataset.play,
      sc = SCN[n] || autoScn(f);
    if (sc) ttMount(f, id, n || `${st.les}-${i}`, sc);
  });
};
