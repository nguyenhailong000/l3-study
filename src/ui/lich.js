/* ---------- Lịch học: tính bằng quy tắc, không cần AI ----------
   Ba giai đoạn đếm ngược từ ngày thi: Học -> Ôn tập (75 ngày cuối) -> Mock (40 ngày cuối).
   Lỡ buổi, đổi phút hay thêm việc chỉ xếp lại các buổi trong giai đoạn đang chạy. */
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dt = (s) => new Date(s + 'T12:00:00');
const addD = (s, n) => {
  const d = dt(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
const gap = (a, b) => Math.round((dt(b) - dt(a)) / 864e5);
const dow = (s) => (dt(s).getDay() + 6) % 7;
const dm = (s) => `${+s.slice(8)}/${+s.slice(5, 7)}`;
const hm = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const mh = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
const QM = 1.8; // phút cho một câu, kể cả đọc lời giải
const RV = 75,
  MO = 40,
  LT = 5; // ngày trước kỳ thi: bắt đầu ôn, bắt đầu mock, bắt đầu nhẹ
/* khung giờ người dùng chọn: từ, tới, giờ bắt đầu ưa thích */
const WIN = {
  s: ['Sáng', 420, 690, 480],
  t: ['Trưa', 690, 810, 705],
  c: ['Chiều', 810, 1080, 840],
  o: ['Tối', 1080, 1380, 1200],
};
const nowM = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
const P = {
  exam: '2027-08-12',
  ex: null,
  min: [60, 60, 60, 60, 60, 60, 60],
  win: ['o'],
  wd: null, // khung giờ riêng từng thứ; null thì mọi ngày theo win
  at: {}, // ngày -> giờ bắt đầu buổi học do người dùng kéo tới
  sub: [0, 1, 2, 3, 4, 5],
  today: iso(new Date()),
  now: nowM(),
  ev: [],
  cals: [],
  off: {},
  my: [], // sự kiện tự thêm trong app
  sync: null,
  dn: {},
  td: {},
  tt: {},
  extra: null,
};
/* đổi sự kiện Google Calendar sang dạng gọn; sự kiện qua đêm được cắt theo ngày */
const fromG = (e, cal) => {
  const all = !!e.start.date,
    free = e.transparency === 'transparent' || e.availability === 'AVAILABILITY_FREE',
    base = {
      id: e.id,
      t: e.summary || 'Bận',
      free,
      cal,
      cid: e.cid,
      rw: e.rw,
      ds: /\bLM\s*\d/i.test(e.description || '') ? e.description : '',
      u: /^https:\/\//.test(e.htmlLink || '') ? e.htmlLink : '',
      desc: e.description || '',
      loc: e.location || '',
      by: e.by || '',
      col: /^#[0-9a-f]{6}$/i.test(e.color) ? e.color : '',
    };
  if (all) {
    const o = [];
    for (let d = e.start.date, n = 0; d < (e.end.date || addD(d, 1)) && n < 60; d = addD(d, 1), n++)
      o.push({ ...base, d, all: 1, a: '00:00', b: '24:00' });
    return o;
  }
  const a = new Date(e.start.dateTime),
    b = new Date(e.end.dateTime),
    f = (x) => hm(x.getHours() * 60 + x.getMinutes()),
    o = [];
  let d = iso(a),
    k = f(a);
  while (d < iso(b)) {
    o.push({ ...base, d, a: k, b: '24:00' });
    d = addD(d, 1);
    k = '00:00';
  }
  if (f(b) !== '00:00' || !o.length) o.push({ ...base, d, a: k, b: f(b) });
  return o;
};
/* chữ đen hay trắng tùy độ sáng của màu sự kiện */
const tint = (c) => {
  if (!c) return '';
  const n = parseInt(c.slice(1), 16);
  return `--ec:${c};--ei:${(n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114 > 150000 ? '#1f1f1f' : '#fff'};`;
};
/* ngày thi: ngày tự đặt (P.xm) thắng, không đặt thì lấy sự kiện thi trong lịch */
const pickEx = () => {
  const x = P.ev.filter((e) => isEx(e) && e.d >= P.today).sort((a, b) => (a.d < b.d ? -1 : 1))[0];
  P.ex = (!P.xm && x) || null;
  if (P.xm || x) P.exam = P.xm || x.d;
  PLC = null;
};
/* sự kiện tự thêm: lặp hằng tuần thì trải tới ngày thi */
const myEv = () =>
  P.my.flatMap(({ wk, x, ...m }) => {
    const o = [];
    for (let d = m.d, n = 0; d <= P.exam && n < 60; d = addD(d, 7), n++) {
      if (x?.[d] !== 0) o.push({ ...m, d, ...x?.[d], o: d, my: 1, ds: '', u: '' });
      if (!wk) break;
    }
    return o;
  });
/* ghép lịch Google với sự kiện tự thêm, bỏ các lịch đã tắt. Bận hay rảnh theo đúng sự kiện đặt */
const mix = () => {
  P.ev = (P.all || []).filter((e) => !P.off[e.cal]).concat(myEv());
  pickEx();
};
/* nhận lịch mới rồi xếp lại */
const setEv = (L, at) => {
  P.all = L;
  P.sync = at || Date.now();
  mix();
};
const QD = {}; // số câu đã làm của từng bài
/* đọc tên sự kiện: "Lớp CFA: AA LM4", "CFA L3 Derivatives LM 2" */
const SN = [
  /\bAA\b|asset alloc/i,
  /\bPC\b|portfolio construction/i,
  /\bPM\b|pathway/i,
  /\bDER\b|derivat|options|swaps|currency/i,
  /\bPERF\b|performance/i,
  /\bETH\b|ethic|đạo đức/i,
];
const isEx = (e) =>
  !e.my &&
  /\bcfa\b/i.test(e.t) &&
  /\bexam\b|(^|\s)thi(\s|$)/i.test(e.t) &&
  !/mock|thử|(?<!đã )đăng ký|registration(?! confirm)|deadline|lệ phí/i.test(e.t);
const isCls = (e) =>
  !e.my && /\bcfa\b/i.test(e.t) && !isEx(e) && /lớp|class|buổi|học|lecture|level|\bLM\b/i.test(e.t);
const taught = (e) => {
  if (P.tt[e.id]) return P.tt[e.id];
  if (!isCls(e)) return [];
  const x = `${e.t} ${e.ds || ''}`,
    s = SN.findIndex((r) => r.test(x)),
    n = (x.match(/\bLM\s*(\d+)/i) || [])[1],
    l = s >= 0 && n && LM.find((y) => y.s === s && y.n === +n);
  return l ? [l.id] : [];
};
const phase = (d) => {
  const n = gap(d, P.exam);
  return n < 0 ? 'x' : n === 0 ? 'e' : n <= MO ? 'm' : n <= RV ? 'r' : 'l';
};
const evs = (d) => P.ev.filter((e) => e.d === d);
/* sự kiện Bận đè lên khoảng này (phút trong ngày) */
const clash = (d, a, b) => evs(d).find((e) => !e.my && !e.free && (e.all || (mh(e.a) < b && mh(e.b) > a)));
/* ngày có lớp CFA: không tự học gì thêm */
const clsDay = (d) => evs(d).some(isCls);
/* buổi CFA tự thêm trong app; đè lên việc Bận hay rơi vào ngày có lớp thì không tính */
const own = (d) =>
  (clsDay(d) ? [] : evs(d))
    .filter((e) => e.my && !clash(d, mh(e.a), mh(e.b)))
    .sort((a, b) => mh(a.a) - mh(b.a));
const cap = (d) => {
  const o = own(d);
  if (o.length) return o.reduce((t, e) => t + mh(e.b) - mh(e.a), 0);
  const b = d in P.td ? P.td[d] : P.min[dow(d)];
  return b + (P.extra && d >= P.extra.a && d <= P.extra.b && b ? P.extra.m : 0);
};
/* tìm giờ trống: ưu tiên khung đã chọn, kín thì sang giờ khác trong ngày; chừa 15 phút quanh mỗi việc, không xếp vào giờ đã qua */
const busy = (d, took = []) =>
  evs(d)
    .filter((e) => !e.free && !e.all && !e.my)
    .map((e) => [mh(e.a) - 15, mh(e.b) + 15])
    .concat(
      d === P.today ? [[0, P.now + 5]] : [],
      took.map(([s, m]) => [s - 15, s + m + 15]),
    );
const winOf = (d) => P.wd?.[dow(d)] || P.win;
const allday = (d) => evs(d).find((e) => e.all && !e.free);
const slot = (d, m, any, at, took) => {
  if (allday(d)) return null;
  const W = winOf(d),
    E = busy(d, took),
    R = any
      ? [[420, 1350]]
      : Object.keys(WIN)
          .filter((k) => W.includes(k))
          .reduce((o, k) => {
            const [, a, b] = WIN[k],
              p = o.at(-1);
            if (p && p[1] === a) p[1] = b;
            else o.push([a, b]);
            return o;
          }, []),
    an = at ? [at] : W.map((k) => WIN[k][3]);
  let best = null,
    bs = 1e9;
  for (const [a, b] of R)
    for (let s = a; s + m <= b; s += 15) {
      if (!E.every(([x, y]) => s >= y || s + m <= x)) continue;
      const c = Math.min(...an.map((x) => Math.abs(s - x)));
      if (c < bs) {
        bs = c;
        best = s;
      }
    }
  return best;
};
/* một khối không đủ thì chia quanh việc bận, mỗi khối từ 30 phút, vẫn trong khung đã chọn */
const split = (d, m) => {
  const bl = [];
  for (let left = m, k = m; left > 0 && k >= 30;) {
    k = Math.min(k, left);
    const s = slot(d, k, 0, null, bl);
    if (s === null) k -= 15;
    else {
      bl.push([s, k]);
      left -= k;
    }
  }
  return bl.reduce((t, x) => t + x[1], 0) === m ? bl.sort((a, b) => a[0] - b[0]) : null;
};
/* độ dài học được trong ngày: đủ phút trong khung quen, đủ phút ở giờ khác, rồi mới rút ngắn */
const place = (d, m, at) => {
  /* đã tự đặt buổi CFA thì học đúng giờ đó */
  const o = own(d);
  if (o.length) {
    const bl = o.map((e) => [mh(e.a), mh(e.b) - mh(e.a)]);
    return { s: bl[0][0], m: Math.min(m, cap(d)), bl, own: 1 };
  }
  let s;
  if (at) {
    s = slot(d, m, 1, at);
    return s === null ? null : { s, m };
  }
  s = slot(d, m);
  if (s !== null) return { s, m };
  const bl = split(d, m);
  if (bl) return { s: bl[0][0], m, bl };
  s = slot(d, m, 1);
  if (s !== null) return { s, m, mv: 1 };
  for (let k = m - 15; k >= 15; k -= 15) {
    s = slot(d, k);
    if (s !== null) return { s, m: k, cut: 1 };
    s = slot(d, k, 1);
    if (s !== null) return { s, m: k, mv: 1, cut: 1 };
  }
  return null;
};
const T = (k, id, i, m, n) => ({ k, id, i, m, n });
const tname = (t) => {
  const l = t.id && ML[t.id],
    x = t.id && t.i !== undefined && LS(t.id)[t.i];
  const w = l ? `${SUB[l.s].k} LM${l.n}` : '',
    N = t.L ? t.L.length : 1,
    e = N > 1 ? t.L.at(-1).i + 1 : 0;
  return {
    read: [
      `Đọc ${w}, bài ${t.i + 1}${e ? ` tới ${e}` : ''}${t.pt ? `, phần ${t.pt}` : ''}`,
      x && (N > 1 ? t.L.map((y) => LS(y.id)[y.i].t).join('; ') : x.t),
    ],
    q: [`Làm ${t.n} câu ${w}`, x && (N > 1 ? `Của ${N} bài: ${t.L.map((y) => y.i + 1).join(', ')}` : x.t)],
    fix: [`${w}, làm lại ${t.n} câu`, l && `Đang sai ${l.no}% nên được thêm`],
    due: ['Ôn câu sai đến hạn', t.n ? `${t.n} câu` : 'Theo lịch lặp lại'],
    buf: ['Ngày đệm', 'Làm lại câu sai của LM yếu nhất'],
    rev: [`Ôn ${w}`, l && l.t],
    mock: [`Mock ${t.n}, session ${t.i}`, 'Làm liền 2 giờ 12 phút'],
    cor: [`Chữa Mock ${t.n}`, 'Đọc lời giải câu sai, làm lại'],
    weak: ['Câu sai của các mock', 'LM mất nhiều điểm nhất trước'],
    light: ['Ôn nhẹ', 'Công thức và Ethics'],
  }[t.k];
};
const ticon = {
  read: 'read',
  q: 'quiz',
  fix: 'redo',
  due: 'redo',
  buf: 'redo',
  rev: 'book',
  mock: 'clock',
  cor: 'pen',
  weak: 'redo',
  light: 'sum',
};
const tgo = (t) =>
  ({
    read: `les:${t.id}:${t.i}`,
    q: `gq:${t.id}:${(t.L || [t]).map((x) => x.i + '-' + x.n).join('_')}`,
    fix: `quiz:${t.id}`,
    due: 'day',
    buf: 'prac:err',
    rev: `pl:${t.id}`,
    mock: 'prac:mock',
    cor: 'prac:mock',
    weak: 'prac:err',
    light: 'go:form',
  })[t.k];

/* cùng một buổi: đọc trước, làm câu hỏi sau; gộp các bài của cùng LM thành một dòng */
const merge = (L) => {
  const o = [];
  ['due', 'fix', 'read', 'q'].forEach((k) =>
    L.filter((t) => t.k === k).forEach((t) => {
      const p = o.at(-1);
      if (p && p.k === k && p.id === t.id && t.id && k !== 'fix' && !p.pt && !(t.pt && k === 'read')) {
        p.L.push(t);
        p.m += t.m;
        if (t.n) p.n += t.n;
      } else o.push({ ...t, L: [t] });
    }),
  );
  return o.concat(L.filter((t) => !['due', 'fix', 'read', 'q'].includes(t.k)));
};

function build(cv) {
  const now = P.today,
    out = {},
    log = [],
    end = P.exam,
    learnEnd = addD(end, -RV - 1),
    revA = addD(end, -RV),
    revB = addD(end, -MO - 1),
    mocA = addD(end, -MO);
  const cls = {};
  P.ev.filter(isCls).forEach((e) =>
    taught(e).forEach((id) => {
      if (!(cls[id] < e.d)) cls[id] = e.d;
    }),
  );
  /* việc còn lại của giai đoạn học */
  const LP = LM.filter((l) => P.sub.includes(l.s)); // chỉ xếp các môn đã chọn; mock luôn đủ 6 môn
  const order = [...LP].sort((a, b) => {
    const g = (l) => {
      const k = rdn(l.id);
      return k && k < LS(l.id).length ? 0 : 1;
    };
    return g(a) - g(b) || a.s - b.s || a.n - b.n;
  });
  let rd = 0,
    qn = 0;
  const raw = [];
  order.forEach((l) =>
    LS(l.id).forEach((_, i) => {
      const k = key(l.id, i);
      if (!RD.has(k) && !cls[l.id]) {
        raw.push(T('read', l.id, i, rmin(l.id, i)));
        rd += rmin(l.id, i);
      }
      const n = Math.max(0, QL[l.id][i].length - (QD[k] || 0));
      if (n) {
        raw.push(T('q', l.id, i, 0, n));
        qn += n;
      }
    }),
  );
  const fix = LP.filter((l) => l.ok && l.no / (l.ok + l.no) >= 0.25)
    .sort((a, b) => b.no - a.no)
    .map((l) => ({ ...T('fix', l.id, undefined, 18, 10) }))
    .filter((t) => !(P.fx || {})[t.id]);
  const free = (d) => !clsDay(d) && cap(d) > 0;
  let av = 0;
  for (let d = now; d <= learnEnd; d = addD(d, 1)) if (free(d)) av += cap(d) - 8;
  const need = rd + qn * QM + fix.length * 18,
    room = av * 0.92 - rd - fix.length * 18;
  const cov = cv ?? Math.min(1, Math.max(0.3, Math.floor((room / (qn * QM || 1)) * 20) / 20 + 0.1)),
    short = Math.max(0, Math.round(rd + qn * QM * 0.3 + fix.length * 18 - av));
  const Q = raw
    .map((t) => (t.k === 'q' ? { ...t, n: Math.round(t.n * cov) } : t))
    .filter((t) => t.k !== 'q' || t.n > 0)
    .map((t) => (t.k === 'q' ? { ...t, m: Math.ceil(t.n * QM) } : t));
  Q.forEach((t) => {
    if (cls[t.id] && t.k === 'q') t.from = addD(cls[t.id], 1);
  });
  const fin = {};
  let last = null,
    started = WRONG.length > 0;
  const put = (d, items, at) => {
    if (!items.length) return;
    const m = items.reduce((t, x) => t + x.m, 0),
      p = (P.at[d] && place(d, m, P.at[d])) || place(d, m, at) || { s: null, m: 0 };
    if (p.s === null) return (out[d] = { items: [], m: 0, none: 1 });
    if (p.m < m) {
      let k = m - p.m;
      items = items.map((t) => ({ ...t }));
      while (k > 0 && items.length) {
        const t = items.at(-1);
        if (t.m > k) {
          t.m -= k;
          k = 0;
        } else {
          k -= t.m;
          items.pop();
        }
      }
    }
    out[d] = {
      items,
      m: items.reduce((t, x) => t + x.m, 0),
      s: p.s,
      bl: p.bl,
      mv: p.mv,
      cut: p.cut,
      own: p.own,
    };
    return p.s;
  };
  const fill = (d, room, L, from) => {
    const got = [];
    while (room >= 8) {
      const i = L.findIndex((t) => !t.from || t.from <= from);
      if (i < 0) break;
      const t = L[i];
      if (t.m <= room + 5) {
        got.push({ ...t, pt: t.pt ? t.pt : 0 });
        L.splice(i, 1);
        room -= t.m;
        if (t.k === 'read' || t.k === 'q') {
          fin[t.id] = d;
          last = d;
        }
      } else if (room >= 12) {
        if (t.k === 'q') {
          const n = Math.max(3, Math.floor(room / QM));
          got.push({ ...t, n, m: Math.ceil(n * QM) });
          t.n -= n;
          t.m = Math.ceil(t.n * QM);
          if (t.n <= 0) L.splice(i, 1);
        } else {
          got.push({ ...t, m: room, pt: t.pt || 1 });
          t.m -= room;
          t.pt = (t.pt || 1) + 1;
        }
        break;
      } else break;
    }
    return got;
  };
  for (let d = now; d <= learnEnd; d = addD(d, 1)) {
    const c = cap(d),
      done = d === now ? P.dn[d] || [] : [];
    let r = c - done.reduce((t, x) => t + x.m, 0);
    if (clsDay(d)) {
      out[d] = { items: [], m: 0, cls: 1 };
      continue;
    }
    if (!c) continue;
    /* giờ trống ngắn hơn số phút định học thì phần thiếu tự dồn sang buổi sau trong giai đoạn */
    if (done.length && r < 8) {
      out[d] = { items: [], m: 0, done, s: null };
      continue;
    }
    const q = place(d, Math.max(15, r));
    if (!q) {
      out[d] = { items: [], m: 0, none: 1, done };
      continue;
    }
    r = Math.min(r, q.m);
    const got = [];
    if (r >= 15 && started && !done.some((x) => x.k === 'due')) {
      const w = d === now ? DUE() : 0,
        m = w ? Math.min(Math.ceil(w * 1.5), Math.round(r / 2.5)) : Math.min(10, Math.round(r / 4));
      got.push(T('due', null, undefined, m, w));
      r -= m;
    }
    if (r >= 25 && fix.length && gap(now, d) % 2 === 1) {
      const t = fix.shift();
      got.push(t);
      r -= t.m;
    }
    const g = fill(d, r, Q, d);
    if (g.length) started = true;
    got.push(...g);
    if (!g.length && r >= 15 && !Q.length) got.push(T('buf', null, undefined, Math.min(r, 30)));
    if (got.length) {
      put(d, got);
      out[d].items = merge(out[d].items);
    } else if (done.length) out[d] = { items: [], m: 0, s: null };
    if (d === now && out[d]) out[d].done = done;
  }
  const over = Q.reduce((t, x) => t + x.m, 0);
  /* chưa vừa thì bớt câu luyện từng 5%, giữ nguyên phần đọc */
  if (over && cov > 0.3) return build(Math.max(0.3, Math.round((cov - 0.05) * 20) / 20));
  /* ôn tập: chia phút theo điểm thi của từng LM, không phụ thuộc tiến độ giai đoạn học */
  const rdays = [];
  for (let d = revA; d <= revB; d = addD(d, 1)) if (!clsDay(d) && cap(d)) rdays.push(d);
  const rt = rdays.reduce((t, d) => t + cap(d), 0),
    sp = LP.reduce((t, l) => t + l.p, 0),
    R = LP.map((l) => ({
      ...T('rev', l.id, undefined, Math.max(8, Math.floor(8 + (l.p / sp) * (rt * 0.86 - 8 * LP.length)))),
    }));
  rdays.forEach((d) => {
    if (d < now) return;
    let r = cap(d);
    const got = [];
    while (r >= 8 && R.length) {
      const t = R[0];
      if (t.m <= r + 6) {
        got.push({ ...t });
        R.shift();
        r -= t.m;
      } else {
        got.push({ ...t, m: r });
        t.m -= r;
        r = 0;
      }
    }
    if (!got.length) got.push(T('buf', null, undefined, r));
    put(d, got);
  });
  /* mock: mỗi cuối tuần một đề, mỗi ngày một session; ngày thường chữa bài */
  const ses = [1, 2, 3, 4].flatMap((n) => [
    [n, 1],
    [n, 2],
  ]);
  let late = 0,
    cor = [];
  for (let d = mocA; d < end; d = addD(d, 1)) {
    const n = gap(d, end);
    if (clsDay(d)) {
      if (dow(d) > 4) late++;
      continue;
    }
    const c = cap(d);
    if (!c) {
      if (dow(d) > 4 && ses.length) late++;
      continue;
    }
    if (n <= LT) {
      put(d, [T('light', null, undefined, n === 1 ? 20 : Math.min(45, c || 30))]);
      continue;
    }
    if (ses.length && (dow(d) > 4 || late > 0)) {
      if (slot(d, 132, 1) !== null) {
        const [a, b] = ses.shift();
        put(d, [T('mock', null, b, 132, a)], P.ex && !P.ex.all ? Math.min(1218, mh(P.ex.a)) : 840);
        /* tập đúng giờ thi thật */ if (dow(d) < 5) late--;
        if (b === 2) cor = [a, a, a];
        continue;
      }
      late++;
    }
    if (c) put(d, [cor.length ? T('cor', null, undefined, c, cor.shift()) : T('weak', null, undefined, c)]);
  }
  /* nhật ký: vì sao một ngày khác thường lệ */
  const wn = (d) =>
      winOf(d)
        .map((k) => WIN[k][0].toLowerCase())
        .join(', '),
    nm = (d) =>
      [
        ...new Set(
          evs(d)
            .filter((e) => !e.free)
            .map((e) => `"${e.t}"`),
        ),
      ]
        .slice(0, 2)
        .join(' và ');
  for (let d = now; d < end; d = addD(d, 1)) {
    const c = evs(d).find(isCls),
      o = out[d];
    if (c) {
      const id = taught(c);
      log.push([
        d,
        `Có lớp CFA ${c.a} tới ${c.b} nên nghỉ tự học.${id.length ? ` Đã bỏ phần đọc ${id.map((x) => `${SUB[ML[x].s].k} LM${ML[x].n}`).join(', ')}.` : ''}`,
      ]);
    } else if (o && o.none)
      log.push([
        d,
        d === now && !nm(d)
          ? 'Hôm nay đã muộn, phần này dồn sang các buổi sau.'
          : `${nm(d) || 'Lịch'} kín giờ, phần này dồn sang các buổi sau.`,
      ]);
    else if (o && o.mv)
      log.push([
        d,
        `Khung ${wn(d)} ${d === now && !nm(d) ? 'đã qua' : `vướng ${nm(d)}`} nên buổi học sang ${hm(o.s)}${o.cut ? `, còn ${o.m} phút` : ''}.`,
      ]);
    else if (o && o.cut) log.push([d, `${nm(d)} chiếm giờ nên hôm đó chỉ còn ${o.m} phút.`]);
  }
  return { out, log, fin, last: over ? null : last, cov, short, over, need, learnEnd, revA, revB, mocA };
}
let PLC = null;
const PL = () => {
  if (!PLC) {
    P.now = nowM();
    PLC = build();
  }
  return PLC;
};
/* "Học tiếp" luôn là bài đọc gần nhất trong lịch, để Tổng quan và Lịch học không nói hai việc khác nhau */
{
  const n0 = next;
  next = () => {
    const o = PL().out;
    for (const d of Object.keys(o).sort()) {
      const t = d >= P.today && o[d].items.find((x) => x.k === 'read');
      if (t) return ML[t.id];
    }
    return n0();
  };
}
{
  const d1 = draw;
  draw = (en, c) => {
    PLC = null;
    d1(en, c);
    if (st.view === 'cal' && !en) document.body.classList.remove('ent');
    if (st.view === 'cal') fitCal();
  };
}

/* đánh dấu xong một việc hôm nay */
const doT = (t, on) => {
  const L = (P.dn[P.today] = P.dn[P.today] || []);
  if (on) L.push(t);
  else L.splice(L.indexOf(t), 1);
  (t.L || [t]).forEach((x) => {
    const k = x.id && x.i !== undefined && key(x.id, x.i);
    if (x.k === 'read' && !x.pt) RD[on ? 'add' : 'delete'](k);
    if (x.k === 'q') QD[k] = Math.max(0, (QD[k] || 0) + (on ? x.n : -x.n));
  });
  if (t.k === 'fix') (P.fx = P.fx || {})[t.id] = on;
};
const planDone = (id, i) => {
  const t = ((PL().out[P.today] || {}).items || []).find(
    (x) => x.k === 'read' && x.id === id && x.i === i && x.L.length === 1 && x.pt,
  );
  (P.dn[P.today] = P.dn[P.today] || []).push(t || T('read', id, i, rmin(id, i)));
  PLC = null;
};

/* ---------- giao diện ---------- */
const PN = { l: 'Học', r: 'Ôn tập', m: 'Mock' };
const DN = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ Nhật'];
const dayN = (d) =>
  d === P.today ? 'Hôm nay' : d === addD(P.today, 1) ? 'Ngày mai' : `${DN[dow(d)]} ${dm(d)}`;
const task = (t, i, d, done) => {
  const [a, b] = tname(t);
  return `<div class="tk1 ${done ? 'isd' : ''}">${d === P.today ? `<button class="tick" data-a="tkd:${done ? 1 : 0}:${i}" aria-label="${done ? 'Bỏ đánh dấu' : 'Đánh dấu xong'}" aria-pressed="${!!done}">${done ? ic('ok') : ''}</button>` : `<i class="ti1">${ic(ticon[t.k])}</i>`}<button data-a="${tgo(t)}"><b>${a}</b><small>${esc(b || '')}</small></button><em class="n">${t.m}′</em></div>`;
};
const dayBody = (d) => {
  const o = PL().out[d],
    ph = phase(d),
    E = evs(d);
  if (ph === 'e') return `<p class="exd">${ic('flag')}Ngày thi${P.ex ? `, ${P.ex.a}` : ''}</p>`;
  if (d < P.today) return `<p class="mu off">Ngày đã qua</p>`;
  const D0 = (o && o.done) || [];
  return o && (o.items.length || D0.length)
    ? `<div class="ses p-${ph}"><header><b class="n">${o.s != null ? (o.bl || [[o.s, o.m]]).map(([s, m]) => `${hm(s)} tới ${hm(s + m)}`).join(', ') : ''}</b><span class="n">${o.items.length ? `${o.m} phút` : 'Đã xong'}</span></header>${D0.map((t, i) => task(t, i, d, 1)).join('')}${o.items.map((t, i) => task(t, i, d)).join('')}</div>`
    : `<p class="mu off">${o && o.cls ? 'Hôm đó học ở lớp, nghỉ tự học.' : o && o.none ? 'Kín lịch, buổi này dồn sang ngày sau.' : 'Ngày nghỉ.'}</p>`;
};
/* lưới giờ cả ngày: việc riêng lấy từ Google Calendar, buổi học do app xếp vào chỗ trống */
const H0 = 420,
  H1 = 1440,
  py = (m) => `${(((Math.min(H1, Math.max(H0, m)) - H0) / (H1 - H0)) * 100).toFixed(3)}%`; // khung cố định 7:00 tới 24:00
/* đo chỗ còn lại của màn hình một lần, chia đều cho 17 giờ, rồi mới ghi cỡ chữ từng khối */
const fitCal = () => {
  const b = $('.tgs'),
    g = $('.cgr') || b,
    W = wide(),
    top = g.getBoundingClientRect().top + ($('.scr').scrollTop || 0),
    tab = W ? 0 : $('.tab').offsetHeight,
    head = $$('.tgh,.tga', b).reduce((n, e) => n + e.offsetHeight, 0),
    H = Math.max(W ? 400 : 380, innerHeight - top - tab - (W ? 16 : 12)),
    hh = (H - head - 19) / 17;
  g.style.height = `${H}px`;
  $$('.ebk', b).forEach((e) => {
    const h = (e.dataset.m / 60) * hh - 2;
    e.classList.toggle('sm', h < 37);
    e.classList.toggle('xs', h < 15);
    e.classList.toggle('md', h < 74);
    e.style.setProperty('--ln', Math.max(1, Math.floor((h - 24) / 17)));
  });
};
const early = (d) => evs(d).filter((e) => !e.all && mh(e.b) <= H0);
const lanes = (L) => {
  L.sort((a, b) => a.s - b.s || b.e - a.e);
  let g = [],
    end = -1;
  const fl = () => {
    const n = Math.max(1, ...g.map((x) => x.l + 1));
    g.forEach((x) => (x.n = n));
    g = [];
  };
  L.forEach((x) => {
    if (x.s >= end) fl();
    const used = g.filter((y) => y.e > x.s).map((y) => y.l);
    let k = 0;
    while (used.includes(k)) k++;
    x.l = k;
    g.push(x);
    end = Math.max(end, x.e);
  });
  fl();
  return L;
};
const dcol = (d) => {
  const o = PL().out[d],
    L = evs(d)
      .filter((e) => !e.all)
      .map((e) => ({ s: mh(e.a), e: Math.max(mh(e.b), mh(e.a) + 24), v: e }));
  if (o && o.s != null && o.items.length && !o.own)
    (o.bl || [[o.s, o.m]]).forEach(([s, m]) => L.push({ s, e: s + Math.max(m, 24), m, o }));
  const Z = L.filter((x) => x.e > H0);
  return `<div data-d="${d}" class="dcl ${d === P.today ? 'td1' : ''} ${d === st.cd ? 'sl1' : ''}">${lanes(Z)
    .map((x) => {
      const a = Math.max(x.s, H0),
        m = Math.min(x.e, H1) - a,
        pos = `top:calc(${py(a)} + 1px);height:calc(${((m / (H1 - H0)) * 100).toFixed(3)}% - 2px);left:${(x.l / x.n) * 100}%;width:calc(${100 / x.n}% - 3px)" data-m="${m}`;
      if (x.o)
        return `<button class="ebk std p-${phase(d)} ${P.cfa ? 'gc' : ''}" style="${tint(P.cfa)}${pos}" data-a="cd1:${d}" data-k="std" data-s="${x.s}" data-e="${x.s + x.m}" aria-label="Tự học CFA, ${hm(x.s)}, ${x.m} phút"><b>Tự học CFA</b><small class="n">${hm(x.s)}, ${x.m} phút</small><span>${x.o.items.map((t) => tname(t)[0]).join('<br>')}</span>${phase(d) === 'l' ? '<i class="rz"></i>' : ''}</button>`;
      const e = x.v,
        k = isEx(e) ? 'exm' : isCls(e) ? 'cl' : e.free ? 'fr' : '';
      /* sự kiện Google kéo được khi mình có quyền ghi và nó nằm gọn trong một ngày */
      /* buổi CFA tự thêm mang luôn việc cần học của ngày */
      const study =
        o?.own && own(d).some((y) => y.id === e.id) ? o.items.map((t) => tname(t)[0]).join('<br>') : '';
      const drag = e.my ? 'my' : e.rw && window.L3gedit ? 'g' : '';
      return `<button class="ebk ${study ? `std p-${phase(d)}` : k} ${e.col || (study && P.cfa) ? 'gc' : ''}" style="${tint((study && P.cfa) || e.col)}${pos}" data-a="evd:${esc(e.id)}:${d}" ${drag ? `data-k="${drag}" data-id="${esc(e.id)}" data-o="${e.o || ''}" data-s="${mh(e.a)}" data-e="${mh(e.b)}"` : ''} aria-label="${esc(e.t)}, ${e.a} tới ${e.b}"><b>${esc(e.t)}</b><small class="n">${e.a} tới ${e.b}</small>${study ? `<span>${study}</span>` : ''}${drag ? '<i class="rz"></i>' : ''}</button>`;
    })
    .join('')}${d === P.today && P.now >= H0 ? `<i class="nowl" style="top:${py(P.now)}"></i>` : ''}</div>`;
};
const row1 = (D7, t, f) =>
  D7.some((d) => f(d).length)
    ? `<div class="tga"><i>${t}</i>${D7.map((d) => {
        const L = f(d);
        return `<div>${L.length ? `<button ${L.length === 1 && L[0].col ? `class="gc" style="${tint(L[0].col)}"` : ''} data-a="${L.length > 1 ? `ear:${d}` : `evd:${esc(L[0].id)}:${d}`}">${L[0].all ? '' : `${L[0].a} `}${esc(L[0].t)}${L.length > 1 ? `, +${L.length - 1}` : ''}</button>` : ''}</div>`;
      }).join('')}</div>`
    : '';
const grid = (D7) =>
  `<div class="tgs" style="--n:${D7.length}" aria-label="Lịch từ 7:00 tới 24:00">${D7.length > 1 ? `<div class="tgh"><i></i>${D7.map((d) => `<button data-a="cd:${d}" class="${d === P.today ? 'td1' : ''} ${d === st.cd ? 'sl1' : ''} ${d < P.today ? 'ps' : ''}"><small>${DOW[dow(d)]}</small><b class="n">${+d.slice(8)}</b></button>`).join('')}</div>` : ''}${row1(D7, 'Cả ngày', (d) => evs(d).filter((e) => e.all))}${row1(D7, 'Sớm', early)}<div class="tgb"><div class="hrs">${Array.from({ length: 18 }, (_, i) => `<span class="n" style="top:${(i / 17) * 100}%">${pad(i + 7)}:00</span>`).join('')}</div>${D7.map(dcol).join('')}</div></div>`;
const syncB = () =>
  `<p class="syn1 ${P.err || P.linked === false || (P.sync && Date.now() - new Date(P.sync) > 864e5) ? 'bad' : ''}"><i></i><span>${P.err ? esc(P.err) : P.sync ? `${P.chg ? 'Lịch vừa đổi, đã xếp lại lúc' : 'Google Calendar, cập nhật'} ${new Date(P.sync).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', ...(iso(new Date(P.sync)) !== P.today && { day: 'numeric', month: 'numeric' }) })}` : 'Chưa nối Google Calendar'}${!P.err && P.sync && Date.now() - new Date(P.sync) > 864e5 ? ', đã cũ hơn một ngày' : ''}</span>${P.linked === false ? '<button class="lnk" data-a="gcal">Nối Google Calendar</button>' : ''}</p>`;
/* lớp gần nhất đã học mà chưa biết dạy bài nào: hỏi một lần */
const askC = () => {
  const e = P.ev
    .filter(
      (x) =>
        isCls(x) &&
        (x.d < P.today || (x.d === P.today && mh(x.b) <= P.now)) &&
        !taught(x).length &&
        !P.tt[x.id],
    )
    .sort((a, b) => (a.d > b.d ? -1 : 1))[0];
  return e
    ? `<section class="msb q1">${ic('cal')}<div><b>Lớp CFA ${dayN(e.d).toLowerCase()} dạy bài nào?</b><p>Chọn để lịch không bắt bạn đọc lại bài đã học ở lớp.</p><div class="rw"><button class="pr" data-a="evd:${esc(e.id)}:${e.d}">Chọn bài</button><button class="gh" data-a="tts:${esc(e.id)}">Bỏ qua</button></div></div></section>`
    : '';
};
const routeB = () => {
  const r = PL(),
    A0 = P.t0 || (P.t0 = P.today),
    W = [gap(A0, r.revA), RV - MO, MO],
    n = gap(P.today, P.exam),
    ph = phase(P.today);
  return `<section class="rt1" aria-label="Lộ trình tới ngày thi"><div class="rtb">${[
    ['l', 'Học', A0, r.learnEnd],
    ['r', 'Ôn tập', r.revA, r.revB],
    ['m', 'Mock', r.mocA, addD(P.exam, -1)],
  ]
    .map(
      ([k, t, a, b], i) =>
        `<div class="p-${k} ${ph === k ? 'on' : ''}" style="flex:${Math.max(W[i], 26)}"><i>${ph === k && k === 'l' ? `<u style="transform:scaleX(${Math.max(0.01, gap(A0, P.today) / W[0])})"></u>` : ''}</i><b>${t}</b><small class="n">${dm(a)}<span> tới ${dm(b)}</span></small></div>`,
    )
    .join(
      '',
    )}<div class="ex1">${ic('flag')}<b>Thi</b><small class="n">${dm(P.exam)}</small></div></div></section>`;
};
/* số phút nhỏ nhất mỗi ngày để kịp: thử thẳng bằng chính bộ xếp lịch, không ước lượng */
const enough = (full) => {
  const m0 = P.min,
    x0 = P.extra;
  P.extra = null;
  let r = null;
  for (let m = Math.min(...m0.filter(Boolean)) + 5; m <= 240; m += 5) {
    P.min = m0.map((x) => (x ? Math.max(x, m) : 0));
    const b = build();
    if (!b.over && (!full || b.cov === 1)) {
      r = m;
      break;
    }
  }
  P.min = m0;
  P.extra = x0;
  return r;
};
const statB = () => {
  const r = PL(),
    n = gap(P.today, P.exam);
  if (r.over || r.cov < 1) {
    const up = r.up === undefined ? (r.up = enough(1)) : r.up,
      h = `${ic('warn')}<span><b>${r.over ? `Thiếu khoảng ${dur(r.over)} để đọc hết note trước ${dm(r.revA)}.` : `Đọc hết note kịp ngày ${dm(r.last)}, nhưng chỉ đủ giờ làm ${Math.round(r.cov * 100)}% question bank.`}</b> ${up ? `Học ${up} phút mỗi ngày thì làm được cả 100%.` : 'Cần thêm ngày học trong tuần hoặc lùi kỳ thi.'}</span>`;
    return `<p class="sta bad ${r.over ? '' : 'mid'}">${h}${up ? `<button class="gh" data-a="setm:${up}">Đổi thành ${up} phút</button>` : ''}</p>`;
  }
  const sl = r.last ? gap(r.last, r.learnEnd) : 0;
  return `<p class="sta">${ic('ok')}<span><b>${n} ngày nữa thi.</b> ${r.last ? `Với lịch này bạn đọc hết note và làm 100% question bank vào ${dm(r.last)}${sl > 0 ? `, còn dư ${sl} ngày đệm` : ''}.` : ''}</span></p>`;
};
const wkA = () => {
  const b = addD(P.today, 7 * (st.wk || 0));
  return addD(b, -dow(b));
};
VIEW.cal = () => {
  const a = wkA(),
    D7 = Array.from({ length: 7 }, (_, i) => addD(a, i)),
    r = PL(),
    W = wide();
  if (!st.cd || !D7.includes(st.cd)) st.cd = D7.includes(P.today) ? P.today : D7[0];
  const ph = phase(st.cd),
    lg = r.log.filter(([d]) => D7.includes(d));
  const nav = `<header class="wkh"><button class="ib" data-a="wk:-1" aria-label="Tuần trước" ${(st.wk || 0) <= 0 ? 'disabled' : ''}>${ic('back')}</button><h2>${dm(D7[0])} tới ${dm(D7[6])}</h2><button class="ib" data-a="wk:1" aria-label="Tuần sau" ${D7[6] >= P.exam ? 'disabled' : ''}>${ic('go')}</button><span class="pch p-${ph}">${PN[ph] || 'Kỳ thi'}</span>${st.wk ? '<button class="lnk" data-a="wk:0">Về tuần này</button>' : ''}${syncB()}<button class="gh cg1" data-a="cset" aria-label="Thời gian học">${ic('gear')}<span>Thời gian học</span></button><button class="kbadd" data-a="myadd">Thêm sự kiện</button></header>`;
  const strip = `<div class="wks">${D7.map((d) => {
    const o = r.out[d];
    return `<button data-a="cd:${d}" class="${d === st.cd ? 'on' : ''} ${d < P.today ? 'ps' : ''}" aria-label="${dayN(d)}"><small>${DOW[dow(d)]}</small><b class="n">${+d.slice(8)}</b><i class="${o && o.items.length ? 'p-' + phase(d) : evs(d).some(isCls) ? 'cl' : ''}"></i></button>`;
  }).join('')}</div>`;
  const side = `<section class="agd"><h3>${dayN(st.cd)}</h3>${dayBody(st.cd)}</section>`,
    whyb = lg.length
      ? `<section class="why1"><h3>Lịch tuần này đã tự chỉnh</h3><ul class="lg1">${lg.map(([d, t]) => `<li><b class="n">${DOW[dow(d)]} ${dm(d)}</b><span>${esc(t)}</span></li>`).join('')}</ul></section>`
      : '';
  const fin = `<section class="cd"><h3>Dự kiến xong từng LM</h3><ul class="lg1 fnl">${Object.entries(r.fin)
    .sort((x, y) => (x[1] < y[1] ? -1 : 1))
    .slice(0, st.fna ? 99 : 6)
    .map(
      ([id, d]) =>
        `<li><b class="n">${dm(d)}</b><button data-a="pl:${id}">${SUB[ML[id].s].k} LM${ML[id].n}. ${esc(ML[id].t)}</button></li>`,
    )
    .join(
      '',
    )}</ul>${Object.keys(r.fin).length > 6 ? `<button class="lnk" data-a="fna">${st.fna ? 'Thu gọn' : `Xem cả ${Object.keys(r.fin).length} LM`}</button>` : ''}</section>`;
  return page(
    'Lịch học',
    `${askC()}${W ? `<div class="cd wkc">${nav}<div class="cgr">${grid(D7)}<aside class="scr2">${side}${whyb}</aside></div></div><div class="cl3">${routeB()}${statB()}</div>` : `${nav}${strip}${grid([st.cd])}${side}${whyb}<div class="cl3">${routeB()}${statB()}</div>`}${fin}`,
    'clp',
  );
};

/* ---------- ba câu hỏi lần đầu, cũng là phần cài đặt ---------- */
const chS = () =>
  `<div class="chs w2 s6">${SUB.map((s, i) => `<button type="button" data-a="ssu:${i}" class="${P.sub.includes(i) ? 'on' : ''}" aria-pressed="${P.sub.includes(i)}">${P.sub.includes(i) ? ic('ok') : ''}<b>${s.n}</b><small>${s.lm.length} LM</small></button>`).join('')}</div>${P.sub.length < 6 ? '<p class="mu ssn">Lịch chỉ xếp các môn đã chọn. Mock exam vẫn đủ 6 môn như đề thật.</p>' : ''}`;
/* hỏi giờ học theo hai nhóm ngày; chỉnh riêng từng thứ nằm trong phần mở thêm */
const GRP = [
  ['T2 tới T6', [0, 1, 2, 3, 4]],
  ['Cuối tuần', [5, 6]],
];
const MINS = [0, 30, 60, 90, 120, 180, 240, 360];
const one = (a) => (a.every((x) => x === a[0]) ? a[0] : null);
const wins = (i) => P.wd?.[i] || P.win;
const hchip = (a, on, body) =>
  `<button type="button" data-a="${a}" class="${on ? 'on' : ''}" aria-pressed="${on}">${body}</button>`;
const chG = (g) => {
  const [name, days] = GRP[g],
    w = one(days.map((i) => wins(i).join())),
    m = one(days.map((i) => P.min[i])),
    on = w === null ? [] : w.split(',');
  return `<fieldset class="hg"><legend>${name}</legend><p>Khung giờ rảnh</p><div class="chs w2">${Object.entries(
    WIN,
  )
    .map(([k, [n, a, b]]) =>
      hchip(`gwi:${g}:${k}`, on.includes(k), `<b>${n}</b><small class="n">${hm(a)} tới ${hm(b)}</small>`),
    )
    .join(
      '',
    )}${hchip(`gwi:${g}:all`, on.length === 4, '<b>Cả ngày</b>')}</div><p>Mỗi ngày học</p><div class="chs w4">${MINS.map(
    (v) => hchip(`gmn:${g}:${v}`, m === v, v ? dur(v) : 'Nghỉ'),
  ).join(
    '',
  )}</div>${w === null || m === null || !MINS.includes(m) ? '<p class="mu">Các ngày đang đặt khác nhau, xem ở phần chỉnh riêng. Bấm một nút để đặt giống nhau.</p>' : ''}</fieldset>`;
};
const hrs = () => `<p class="wsum">Cả tuần: <b class="n">${dur(P.min.reduce((a, b) => a + b, 0))}</b></p>`;
const chWk = () =>
  `<div class="wdl">${DOW.map((n, i) => {
    const w = P.wd?.[i] || P.win,
      m = P.min[i];
    return `<div class="wdr"><b>${n}</b><select data-wm="${i}" aria-label="Số phút ${n}">${[
      ...new Set([0, 30, 60, 90, 120, 180, 240, 300, 360, 480, m]),
    ]
      .sort((a, b) => a - b)
      .map((v) => `<option value="${v}" ${v === m ? 'selected' : ''}>${v ? dur(v) : 'Nghỉ'}</option>`)
      .join(
        '',
      )}</select><button type="button" data-a="wall:${i}">Cả ngày</button><div class="chs">${Object.entries(
      WIN,
    )
      .map(
        ([k, [t]]) =>
          `<button type="button" data-a="wtg:${i}:${k}" class="${w.includes(k) ? 'on' : ''}" aria-pressed="${w.includes(k)}">${t}</button>`,
      )
      .join('')}</div></div>`;
  }).join('')}</div>`;
const setW = (i, w) => {
  P.wd = P.wd || DOW.map(() => [...P.win]);
  P.wd[i] = Object.keys(WIN).filter((k) => w.includes(k));
  PLC = null;
  reS();
};
const exL = () => {
  const day = (d) => `${DN[dow(d)]} ${dm(d)}/${d.slice(0, 4)}`;
  const set = `<input type="date" id="exd1" aria-label="Ngày thi" value="${P.exam}" min="${addD(P.today, 1)}">`;
  if (P.xm)
    return `<b>Ngày thi bạn đặt</b><small>${day(P.xm)}</small>${set}<button type="button" class="lnk" data-a="exauto">Lấy theo lịch</button>`;
  return P.ex
    ? `<b>${esc(P.ex.t)}</b><small>${day(P.ex.d)}, ${P.ex.a}. Sai thì chọn ngày khác</small>${set}`
    : `<b>Ngày thi</b><small>Chưa thấy trong lịch</small>${set}`;
};
const clL = () => {
  const L = P.ev.filter((e) => isCls(e) && e.d >= P.today).sort((a, b) => (a.d < b.d ? -1 : 1));
  return L.length
    ? `<b>${esc(L[0].t)}</b><small>${[...new Set(L.map((e) => dow(e.d)))]
        .sort()
        .map((x) => DOW[x])
        .join(
          ', ',
        )}, từ ${dm(L[0].d)} tới ${dm(L.at(-1).d)}, ${L.length} buổi. Hôm có lớp thì nghỉ tự học</small>`
    : '<b>Lớp CFA</b><small>Không thấy trong lịch</small>';
};
VIEW.setup = () => {
  const k = st.su || 0,
    nx = `<button class="pr full" data-a="sun">Tiếp</button>`;
  const S4 = [
    [
      `Xin chào${CFG.n ? `, ${UN}` : ''}`,
      `Mừng bạn đến với L3 Study. Trả lời 3 câu ngắn, app sẽ xếp lịch học tới tận ngày thi${P.sync ? ' và tự tránh các việc trong Google Calendar của bạn' : ''}.`,
      `<button class="pr full" data-a="sun">Bắt đầu</button>`,
    ],
    ['Bạn muốn học những môn nào?', 'Đang chọn cả 6 môn. Bỏ chọn môn bạn chưa muốn học.', chS() + nx],
    ['Trong tuần bạn học lúc nào?', 'Hôm nào kín, app tự tìm giờ trống khác trong ngày.', chG(0) + nx],
    ['Còn cuối tuần?', 'T7 và CN thường rảnh hơn, có thể chọn cả ngày.', chG(1) + hrs() + nx],
    [
      'Lịch của bạn đã sẵn sàng',
      '',
      `<ul class="fnd"><li>${ic('flag')}<span>${exL()}</span></li><li>${ic('cap')}<span>${clL()}</span></li><li>${ic('cal')}<span><b>Google Calendar ${P.sync ? 'đã' : 'chưa'} nối</b><small>${P.sync ? `${P.ev.filter((e) => !e.free && e.d >= P.today && e.d < addD(P.today, 7)).length} việc trong 7 ngày tới. Buổi học tự tránh các giờ này` : 'Buổi học đang xếp theo giờ bạn chọn'}</small></span></li></ul>${statB()}<button class="pr full" data-a="mkplan">Xem lịch của tôi</button>`,
    ],
  ][k];
  return `<div class="stp1 scr"><div class="sbx">${k ? `<div class="sdt" role="img" aria-label="Bước ${k} trên 4">${[1, 2, 3, 4].map((i) => `<i class="${i <= k ? 'on' : ''}"></i>`).join('')}</div>` : `<span class="wlc">${ic('cap')}</span>`}${k ? `<button class="sbk" data-a="sub1">${ic('back')}Quay lại</button>` : ''}<h1>${S4[0]}</h1>${S4[1] ? `<p class="mu">${S4[1]}</p>` : ''}${S4[2]}</div></div>`;
};
const setS = () =>
  `<div id="cst"><button class="xcl" data-a="csave" aria-label="Đóng">${ic('x')}</button><h2>Kế hoạch học</h2><h3>Giờ học</h3>${chG(0)}${chG(1)}${hrs()}<details class="wdx"><summary>Chỉnh riêng từng thứ</summary>${chWk()}</details><p class="mu">Buổi học tự né việc trong lịch.</p><h3>Môn học</h3>${chS()}<h3>Kỳ thi</h3><div class="exr">${exL()}</div><h3>Lịch đang dùng</h3>${P.cals.map((c) => `<label class="ckf"><input type="checkbox" data-c="${esc(c.id)}" ${P.off[c.id] ? '' : 'checked'}><span>${esc(c.n)}</span></label>`).join('')}<button class="pr full" data-a="csave">Xong</button></div>`;
const reS = () => {
  const c = $('#cst');
  if (c) {
    const s = c.parentElement.scrollTop;
    const open = $('.wdx', c)?.open;
    c.outerHTML = setS();
    if (open) $('#cst .wdx').open = true;
    $('#cst').parentElement.scrollTop = s;
  } else draw(0);
};
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset.c) {
    P.off[t.dataset.c] = t.checked ? 0 : 1;
    mix();
    save1();
    draw(0);
  }
  if (t.dataset.wm !== undefined) {
    const i = +t.dataset.wm;
    if (+t.value || P.min.filter(Boolean).length > 1 || !P.min[i]) P.min[i] = +t.value;
    PLC = null;
    reS();
  }
  if (t.id === 'exd1' && t.value) {
    P.xm = t.value;
    pickEx();
    reS();
    save1();
  }
});
let save1 = () => {};
Object.assign(I, {
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  loc: 'M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  txt: 'M4 6h16M4 12h16M4 18h10',
});
/* mô tả từ Google có thể là HTML: chỉ lấy chữ */
const gtext = (h) =>
  new DOMParser()
    .parseFromString(String(h).replace(/<br\s*\/?>|<\/(p|li|div)>/gi, '$&\n'), 'text/html')
    .body.textContent.trim();
/* buổi CFA tự thêm: liệt kê việc cần học, hoặc nói vì sao chưa xếp */
const mineInfo = (e, d) => {
  const x = clash(d, mh(e.a), mh(e.b)),
    o = PL().out[d];
  if (x) return `Đang trùng lịch Bận "${esc(x.t)}", nên chưa xếp bài.`;
  if (!o?.own || !o.items.length) return 'Buổi tự học CFA';
  return o.items.map((t) => `<p><b>${esc(tname(t)[0])}</b> · ${t.m}′</p>`).join('');
};
/* khung xem sự kiện, bố cục như Google Calendar */
const evF = (id, d) => {
  const e = P.ev.find((x) => x.id === id && x.d === d),
    c = isCls(e),
    tk = taught(e),
    wk = e.my && P.my.find((x) => x.id === id)?.wk,
    row = (i, h) => `<div class="grw">${i}<div>${h}</div></div>`;
  const tools = e.my
    ? `<button data-a="myed:${esc(id)}:${d}" aria-label="Sửa">${ic('pen')}</button>${wk ? '' : `<button data-a="mydel:${esc(id)}" aria-label="Xóa">${ic('trash')}</button>`}`
    : `${e.rw ? `<button data-a="ged:${esc(id)}:${d}" aria-label="Sửa">${ic('pen')}</button><button data-a="gdel:${esc(id)}:${d}" aria-label="Xóa">${ic('trash')}</button>` : ''}${e.u ? `<a href="${esc(e.u)}" target="_blank" rel="noopener" aria-label="Mở trong Google Calendar">${ic('cal')}</a>` : ''}`;
  return `<div id="evs1" class="gev"><div class="gbar">${tools}<button data-a="shutd" aria-label="Đóng">${ic('x')}</button></div>${row(`<i class="gsw" style="${e.col ? `background:${e.col}` : ''}"></i>`, `<h2>${esc(e.t)}</h2><p>${DN[dow(d)]}, ${dm(d)} · ${e.all ? 'cả ngày' : `${e.a} – ${e.b}`}</p>`)}${e.loc ? row(ic('loc'), esc(e.loc)) : ''}${e.desc ? row(ic('txt'), `<p class="gds">${esc(gtext(e.desc))}</p>`) : ''}${e.my ? row(ic('cal'), mineInfo(e, d)) : row(ic('cal'), `${esc(e.cal || '')}<p class="mu">${e.free ? 'Rảnh' : 'Bận'}${e.by ? ` · Tạo bởi: ${esc(e.by)}` : ''}</p>`)}${wk ? `<div class="rw"><button class="gh" data-a="mydel:${esc(id)}:${e.o}">Xóa buổi này</button><button class="gh" data-a="mydel:${esc(id)}">Xóa cả chuỗi</button></div>` : ''}${c ? `<h3>Lớp dạy bài nào?</h3><div class="lmp">${SUB.map((s) => `<details ${s.lm.some((n) => tk.includes(n.id)) ? 'open' : ''}><summary>${s.n}</summary>${s.lm.map((n) => `<label class="ckf"><input type="checkbox" value="${n.id}" ${tk.includes(n.id) ? 'checked' : ''}><span>LM${n.lm}. ${esc(n.title)}</span></label>`).join('')}</details>`).join('')}</div><button class="pr full" data-a="tts:${esc(id)}">Lưu</button>` : ''}</div>`;
};
const myF = (e = {}) => {
  const m = e.id && P.my.find((x) => x.id === e.id),
    d = e.d || (st.cd && st.cd >= P.today ? st.cd : P.today),
    k = m ? `${m.id}:${e.o}` : '';
  return `<div id="myf"><button class="xcl" data-a="shutd" aria-label="Đóng">${ic('x')}</button><h2>${m ? 'Sửa buổi CFA' : 'Thêm buổi CFA'}</h2><label>Tên<input id="myt" maxlength="80" value="${esc(m ? m.t : 'CFA')}"></label><label>Ngày<input type="date" id="myd" value="${d}" min="${P.today}"></label><label>Từ<input type="time" id="mya" value="${e.a || '19:00'}"></label><label>Đến<input type="time" id="myb" value="${e.b || '21:00'}"></label><label class="ckf"><input type="checkbox" id="myw" ${m?.wk ? 'checked' : ''}><span>Lặp lại hằng tuần</span></label>${m?.wk ? '<label class="ckf"><input type="checkbox" id="my1" checked><span>Đổi ngày giờ chỉ cho buổi này</span></label>' : ''}<button class="pr full" data-a="mysave${m ? `:${k}` : ''}">Lưu</button>${m ? `<div class="rw">${m.wk ? `<button class="gh" data-a="mydel:${k}">Xóa buổi này</button>` : ''}<button class="gh" data-a="mydel:${m.id}">${m.wk ? 'Xóa cả chuỗi' : 'Xóa'}</button></div>` : ''}</div>`;
};
/* sửa sự kiện Google: đổi ngay trên màn hình, Google từ chối thì trả lại như cũ */
const gsend = async (e, edit, now) => {
  const was = P.all,
    same = (x) => x.id === e.id && x.cid === e.cid;
  P.all = now ? P.all.map((x) => (same(x) ? { ...x, ...now } : x)) : P.all.filter((x) => !same(x));
  mix();
  draw(0);
  try {
    await window.L3gedit({ cal: e.cid, id: e.id, ...edit });
    RB.toast(edit.del ? 'Đã xóa trên Google Calendar' : 'Đã lưu lên Google Calendar');
  } catch (x) {
    P.all = was;
    mix();
    draw(0);
    if (x.message !== 'scope') return RB.toast('Chưa lưu được lên Google: ' + x.message);
    sheet(
      `<div id="myf"><h2>Cần thêm quyền sửa lịch</h2><p>App mới chỉ được xem lịch của bạn. Bấm nối lại và đồng ý quyền sửa sự kiện, rồi sửa lại lần nữa.</p><button class="pr full" data-a="gcal">Nối lại Google Calendar</button><button class="gh" data-a="shutd">Để sau</button></div>`,
    );
  }
};
/* giờ địa phương gửi cho Google; 24:00 là 00:00 ngày sau */
const stamp = (d, m) => `${m >= 1440 ? addD(d, 1) : d}T${hm(m % 1440)}:00`;
const oneDay = (e) => !e.all && P.all.filter((x) => x.id === e.id && x.cid === e.cid).length === 1;
const gF = (e) =>
  `<div id="myf"><button class="xcl" data-a="shutd" aria-label="Đóng">${ic('x')}</button><h2>Sửa sự kiện</h2><label>Tên<input id="gt" value="${esc(e.t)}"></label>${oneDay(e) ? `<label>Ngày<input type="date" id="gd" value="${e.d}"></label><label>Từ<input type="time" id="ga" value="${e.a}"></label><label>Đến<input type="time" id="gb" value="${e.b === '24:00' ? '23:59' : e.b}"></label>` : ''}<label>Địa điểm<input id="gl" value="${esc(e.loc)}"></label><label>Mô tả<textarea id="gs" rows="5" ${e.desc.length >= 8000 ? 'readonly' : ''}>${esc(gtext(e.desc))}</textarea></label><label>Hiển thị là<select id="gf"><option value="opaque">Bận, không xếp học CFA</option><option value="transparent" ${e.free ? 'selected' : ''}>Rảnh, xếp học CFA được</option></select></label><p class="mu">Sự kiện lặp: chỉ đổi buổi này.</p><button class="pr full" data-a="gsave:${esc(e.id)}:${e.d}">Lưu</button></div>`;
const gev = (id, d) => P.ev.find((x) => x.id === id && x.d === d);

/* bấm ra ngoài khung lịch thì đóng; bấm bên trong rồi thả ra ngoài thì không */
{
  let outside = false;
  document.addEventListener('pointerdown', (e) => (outside = e.target.id === 'dlg'));
  document.addEventListener('click', (e) => {
    if (!outside || e.target.id !== 'dlg') return;
    if ($('#cst')) A.csave();
    else if ($('#evs1, #myf')) shutD();
  });
}

/* lưu thay đổi của sự kiện tự thêm hay buổi học rồi xếp lại */
const redo = () => {
  mix();
  save1();
  draw(0);
};
const keoNew = (d, a, b) =>
  d < P.today ? RB.toast('Ngày đã qua') : sheet(myF({ d, a: hm(a), b: hm(Math.min(b, 1439)) }));
const NOCLS = 'Hôm đó có lớp CFA nên không tự học thêm';
const keoMove = (el, d, s, e) => {
  const { k, id, o } = el.dataset,
    from = el.closest('.dcl').dataset.d;
  if (d < P.today || from < P.today) return RB.toast('Ngày đã qua');
  if (k === 'std') {
    if (d !== from) return RB.toast('Buổi học chỉ đổi giờ trong ngày');
    const len = +el.dataset.e - el.dataset.s;
    if (e - s !== len) P.td[d] = Math.max(15, PL().out[d].m - len + e - s);
    else P.at[d] = s;
  } else if (k === 'g') {
    const x = gev(id, from);
    if (!oneDay(x)) return RB.toast('Sự kiện nhiều ngày: sửa trong Google Calendar');
    return gsend(
      x,
      { patch: { start: stamp(d, s), end: stamp(d, e) } },
      { d, a: hm(s), b: e >= 1440 ? '24:00' : hm(e) },
    );
  } else {
    if (clsDay(d)) return RB.toast(NOCLS);
    const x = clash(d, s, e);
    if (x) return RB.toast(`Trùng lịch Bận "${x.t}", không xếp CFA vào được`);
    const m = P.my.find((x) => x.id === id),
      t = { d, a: hm(s), b: hm(Math.min(e, 1439)) };
    if (m.wk) {
      (m.x = m.x || {})[o] = t;
      RB.toast('Đã đổi riêng buổi này');
    } else Object.assign(m, t);
  }
  redo();
};
const keoSwipe = (n) => {
  const d = addD(st.cd, n),
    mon = addD(P.today, -dow(P.today));
  if (d < mon || d > P.exam) return;
  st.wk = Math.floor(gap(mon, d) / 7);
  st.cd = d;
  draw(0);
  $('.tgs')?.animate(
    [
      { transform: `translateX(${n * 32}px)`, opacity: 0.3 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 200, easing: 'ease-out' },
  );
};
Object.assign(A, {
  exauto: () => {
    P.xm = '';
    pickEx();
    reS();
    save1();
  },
  wk: (n) => {
    st.wk = +n ? (st.wk || 0) + +n : 0;
    st.cd = null;
    draw(0);
  },
  cd: (d) => {
    st.cd = d;
    draw(0);
  },
  fna: () => {
    st.fna = !st.fna;
    draw(0);
  },
  tkd: (done, i) => {
    const o = PL().out[P.today];
    +done ? doT(o.done[i], 0) : doT(o.items[i], 1);
    draw(0);
  },
  setm: (m) => {
    P.min = P.min.map((x) => (x ? Math.max(x, +m) : 0));
    draw(0);
  },
  cset: () => sheet(setS()),
  myadd: () => sheet(myF()),
  mysave: (id, o) => {
    const t = $('#myt').value.trim(),
      d = $('#myd').value,
      a = $('#mya').value,
      b = $('#myb').value,
      wk = $('#myw').checked ? 1 : 0;
    if (!t || !d || !a || !b || a >= b) return RB.toast('Cần có tên, ngày, và giờ kết thúc sau giờ bắt đầu');
    if (clsDay(d)) return RB.toast(NOCLS);
    const busyEv = clash(d, mh(a), mh(b));
    if (busyEv) return RB.toast(`Trùng lịch Bận "${busyEv.t}", không xếp CFA vào được`);
    const m = id && P.my.find((x) => x.id === id);
    if (!m) P.my.push({ id: `my${Date.now()}`, t, d, a, b, wk });
    else if (m.wk && wk && $('#my1').checked) {
      Object.assign(m, { t });
      (m.x = m.x || {})[o] = { d, a, b };
    } else {
      /* dời cả chuỗi đúng bằng số ngày buổi đang sửa được dời */
      const was = m.x?.[o]?.d || o;
      Object.assign(m, { t, wk, a, b, d: wk ? addD(m.d, gap(was, d)) : d });
      delete m.x;
    }
    shutD();
    st.cd = d;
    st.wk = Math.floor(gap(addD(P.today, -dow(P.today)), d) / 7);
    redo();
  },
  mydel: (id, o) => {
    const m = P.my.find((x) => x.id === id);
    if (o) (m.x = m.x || {})[o] = 0;
    else P.my = P.my.filter((x) => x !== m);
    shutD();
    redo();
  },
  wall: (i) => setW(+i, Object.keys(WIN)),
  wtg: (i, k) => {
    const w = P.wd?.[i] || P.win,
      next = w.includes(k) ? w.filter((x) => x !== k) : [...w, k];
    if (next.length) setW(+i, next);
  },
  csave: () => {
    shutD();
    draw(0);
    save1();
  },
  mkplan: () => {
    st.wk = 0;
    st.cd = P.today;
    A.go('cal');
    save1();
  },
  ssu: (i) => {
    i = +i;
    const on = P.sub.includes(i);
    if (on && P.sub.length < 2) return;
    P.sub = on ? P.sub.filter((x) => x !== i) : [...P.sub, i].sort();
    PLC = null;
    reS();
  },
  gwi: (g, k) => {
    const days = GRP[g][1],
      cur = Object.keys(WIN).filter((w) => days.some((i) => wins(i).includes(w))),
      same = one(days.map((i) => wins(i).join())) !== null;
    const next =
      k === 'all'
        ? Object.keys(WIN)
        : !same
          ? [k]
          : cur.includes(k)
            ? cur.filter((w) => w !== k)
            : [...cur, k];
    if (!next.length) return;
    P.wd = P.wd || DOW.map(() => [...P.win]);
    days.forEach((i) => (P.wd[i] = Object.keys(WIN).filter((w) => next.includes(w))));
    P.win = Object.keys(WIN).filter((w) => P.wd.some((d) => d.includes(w)));
    PLC = null;
    reS();
  },
  gmn: (g, m) => {
    const next = P.min.map((v, i) => (GRP[g][1].includes(i) ? +m : v));
    if (!next.some(Boolean)) return;
    P.min = next;
    PLC = null;
    reS();
  },
  sun: () => {
    st.su = Math.min(4, (st.su || 0) + 1);
    draw(1);
  },
  sub1: () => {
    st.su--;
    draw(1);
  },
  cd1: (d) => {
    st.cd = d;
    draw(0);
    if (!wide()) sheet(`<div class="agd"><h2>${dayN(d)}</h2>${dayBody(d)}</div>`);
  },
  evd: (id, d) => {
    /* chọn luôn ngày đó, để việc cần học hiện ở bên */
    if (gev(id, d)?.my && st.cd !== d) {
      st.cd = d;
      draw(0);
    }
    sheet(evF(id, d));
    /* máy tính: hộp nằm cạnh sự kiện, không phủ tối màn hình */
    const b = wide() && $(`.ebk[data-a="evd:${id}:${d}"]`);
    if (!b) return;
    $('#dlg').classList.add('pop');
    const r = b.getBoundingClientRect(),
      p = $('#dlg .ds'),
      w = p.offsetWidth;
    p.style.left = `${r.left - w - 8 >= 8 ? r.left - w - 8 : Math.min(r.right + 8, innerWidth - w - 8)}px`;
    p.style.top = `${Math.max(8, Math.min(r.top, innerHeight - p.offsetHeight - 8))}px`;
  },
  myed: (id, d) => sheet(myF(gev(id, d))),
  ged: (id, d) => sheet(gF(gev(id, d))),
  gdel: (id, d) => {
    const e = gev(id, d);
    if (!confirm(`Xóa "${e.t}" khỏi Google Calendar?`)) return;
    shutD();
    gsend(e, { del: 1 });
  },
  /* chỉ gửi trường đã đổi, để không làm mất định dạng mô tả */
  gsave: (id, d) => {
    const e = gev(id, d),
      v = (i) => $(i).value,
      t = v('#gt').trim(),
      patch = {},
      now = {};
    if (!t) return RB.toast('Cần có tên');
    if (t !== e.t) patch.summary = now.t = t;
    if (v('#gl') !== e.loc) patch.location = now.loc = v('#gl');
    if (v('#gs') !== gtext(e.desc)) patch.description = now.desc = v('#gs');
    if (v('#gf') !== (e.free ? 'transparent' : 'opaque')) {
      patch.transparency = v('#gf');
      now.free = v('#gf') === 'transparent';
    }
    if ($('#gd')) {
      const nd = v('#gd'),
        a = v('#ga'),
        b = v('#gb') === '23:59' && e.b === '24:00' ? '24:00' : v('#gb');
      if (!nd || !a || !b || a >= b) return RB.toast('Giờ kết thúc phải sau giờ bắt đầu');
      if (nd !== e.d || a !== e.a || b !== e.b) {
        Object.assign(patch, { start: stamp(nd, mh(a)), end: stamp(nd, mh(b)) });
        Object.assign(now, { d: nd, a, b });
      }
    }
    shutD();
    if (Object.keys(patch).length) gsend(e, { patch }, now);
  },
  ear: (d) =>
    sheet(
      `<h2>${dayN(d)}</h2>${evs(d)
        .filter((e) => e.all || mh(e.b) <= H0)
        .map(
          (e) =>
            `<p><button class="lnk" data-a="evd:${esc(e.id)}:${d}"><b>${esc(e.t)}</b></button><br><span class="mu">${e.all ? 'Cả ngày' : `${e.a} tới ${e.b}`}</span></p>`,
        )
        .join('')}<button class="pr full" data-a="shutd">Đóng</button>`,
    ),
  tts: (id) => {
    P.tt[id] = $$('.lmp input:checked').map((x) => x.value);
    shutD();
    draw(0);
    save1();
  },
  tdm: (m) => {
    P.td[P.today] = +m;
    draw(0);
  },
  gq: (id, s) => {
    st.from = st.view;
    const L = s.split('_').flatMap((x) => {
      const [i, n] = x.split('-').map(Number),
        d = QD[key(id, i)] || 0;
      return QL[id][i].slice(d, d + n);
    });
    start([...L.filter((q) => q.v), ...L.filter((q) => !q.v)], ML[id].t);
  },
  gin: () => {
    st.view = 'home';
    draw(1);
  },
});
/* buổi học hôm nay trên Tổng quan */
day = () => {
  const o = PL().out[P.today] || { items: [] },
    D0 = o.done || [],
    c = cap(P.today);
  return `<div class="qu tdq"><div class="qhd"><h3>Buổi học hôm nay</h3>${o.s != null && o.items.length ? `<span class="mu n">${hm(o.s)}, ${o.m} phút</span>` : ''}</div>${o.items.length || D0.length ? D0.map((t, i) => task(t, i, P.today, 1)).join('') + o.items.map((t, i) => task(t, i, P.today)).join('') : `<p class="mu off">${o.cls ? 'Hôm nay học ở lớp, nghỉ tự học.' : 'Hôm nay nghỉ.'}</p>`}${o.cls ? '' : `<div class="hn"><span>Hôm nay có</span><div class="mn">${[30, 60, 90].map((m) => `<button data-a="tdm:${m}" class="${c === m ? 'on' : ''}">${m} phút</button>`).join('')}</div></div>`}<button class="lnk" data-a="go:cal">Xem cả lịch học</button></div>`;
};
