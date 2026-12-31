/* Nối giao diện với dữ liệu thật: tiến độ lấy từ kho cũ (khóa cfa3app-v1, đồng bộ qua account.js),
   mọi thay đổi được ghi lại vào đó. Tên trường phải khớp src/js/merge.js. */
const RB = window.L3B,
  PG = RB.S;
let RS = { done: 0, total: 0, acc: 0, mocks: 0, week: 0, hours: 0, best: 0 };
let DAYS = {},
  live = false;
const dayKey = (t) => iso(new Date(t));
const allQ = Object.values(QQ);
const stateOf = (q) => (RB.isWrong(q) ? 'no' : RB.res(q) === true ? 'ok' : 'new');
const mockSet = (i) => D.SETS.indexOf(MK[i]);

/* ---------- số liệu, tính lại trước mỗi lần vẽ ---------- */
function refresh() {
  let done = 0,
    ok = 0,
    total = 0;
  LM.forEach((l) => {
    const L = BYLM[l.id] || [];
    let a = 0,
      b = 0;
    L.forEach((q) => {
      const r = RB.res(q);
      if (r !== null) done++;
      if (r === true) {
        a++;
        ok++;
      }
      if (RB.isWrong(q)) b++;
    });
    total += L.length;
    l.ok = L.length ? Math.floor((a * 100) / L.length) : 0;
    l.no = L.length ? Math.ceil((b * 100) / L.length) : 0;
  });
  const today = iso(new Date());
  WRONG.splice(
    0,
    WRONG.length,
    ...allQ
      .filter((q) => q.l[0] && ML[q.l[0][0]] && RB.isWrong(q))
      .map((q) => {
        const a = PG.ans[q.id] || {};
        return {
          q,
          l: ML[q.l[0][0]],
          w: a.why || 'Chưa chọn lý do',
          due: a.t && dayKey(a.t) >= today ? 1 : 0,
        };
      }),
  );
  DAYS = {};
  const mark = (d) => (DAYS[d] = (DAYS[d] || 0) + 1);
  const seen = {};
  Object.entries(PG.ans).forEach(([id, a]) => {
    const q = QQ[id];
    if (!a.t || !q) return;
    const d = dayKey(a.t);
    mark(d);
    if (!q.l[0] || !ML[q.l[0][0]]) return;
    const k = d + q.l[0][0],
      x = (seen[k] = seen[k] || { t: 0, d, id: q.l[0][0], n: 0, ok: 0 });
    x.n++;
    if (a.c === q.a) x.ok++;
    x.t = Math.max(x.t, a.t);
  });
  Object.entries(PG.rd || {}).forEach(([k, t]) => {
    mark(dayKey(t));
    seen[k] = { t, d: dayKey(t), rd: k };
  });
  Object.keys(PG.days || {}).forEach((k) => {
    const [y, m, d] = k.split('-').map(Number),
      x = `${y}-${pad(m)}-${pad(d)}`;
    DAYS[x] = DAYS[x] || 1;
  });
  ACT.splice(
    0,
    ACT.length,
    ...Object.values(seen)
      .sort((a, b) => b.t - a.t)
      .slice(0, 5)
      .flatMap((x) => {
        const when = x.d === today ? 'Hôm nay' : dm(x.d);
        if (!x.rd)
          return [
            ['bank', `Question bank, ${ML[x.id].t}`, `${x.n} câu`, when, `${x.ok}/${x.n}`, `pl:${x.id}`],
          ];
        const [id, i] = x.rd.split(':');
        return ML[id] && LS(id)[i]
          ? [['book', LS(id)[i].t, `${SUB[ML[id].s].n}, LM${ML[id].n}`, when, '', `les:${id}:${i}`]]
          : [];
      }),
  );
  /* điểm tăng trong 7 ngày: phần điểm đến từ câu trả lời đúng trong tuần */
  const since = Date.now() - 7 * 864e5;
  const gain = LM.reduce((n, l) => {
    const L = BYLM[l.id] || [];
    return L.length
      ? n + (l.p * L.filter((q) => RB.res(q) === true && (PG.ans[q.id].t || 0) > since).length) / L.length
      : n;
  }, 0);
  /* giờ đã học, ước tính: số phút của các bài đã đọc, cộng 1,5 phút mỗi câu đã làm */
  const read = LM.reduce(
    (n, l) =>
      n +
      LS(l.id).reduce((m, x, i) => m + (RD.has(key(l.id, i)) ? Math.max(1, Math.round(x.w / 200)) : 0), 0),
    0,
  );
  const all = Object.keys(DAYS).sort();
  let best = 0;
  for (let i = 0, run = 0; i < all.length; i++) {
    run = i && addD(all[i - 1], 1) === all[i] ? run + 1 : 1;
    best = Math.max(best, run);
  }
  RS = {
    done,
    total,
    week: gain ? '+' + gain.toFixed(1).replace('.', ',') : 0,
    hours: Math.round((read + done * 1.5) / 60),
    best,
    acc: done ? Math.round((ok * 100) / done) : 0,
    mocks: MK.filter((_, i) => (PG.mock[mockSet(i)] || {}).done).length,
  };
  STREAK = RB.streak();
  const ticked = {};
  Object.values(P.dn)
    .flat()
    .forEach((t) =>
      (t.L || [t]).forEach((x) => {
        if (x.k === 'q') {
          const k = key(x.id, x.i);
          ticked[k] = (ticked[k] || 0) + x.n;
        }
      }),
    );
  LM.forEach((l) =>
    LS(l.id).forEach((_, i) => {
      const k = key(l.id, i);
      QD[k] = Math.max(ticked[k] || 0, QL[l.id][i].filter((q) => RB.res(q) !== null).length);
    }),
  );
}
const dayLevel = (ago) => {
  const n = DAYS[addD(iso(new Date()), -ago)] || 0;
  return !n ? 0 : n < 10 ? 3 : n < 30 ? 4 : 5;
};
const done7 = (i) => !!DAYS[addD(iso(new Date()), i - TODAY)];
const mockState = (i) => {
  const m = PG.mock[mockSet(i)];
  return !m ? 'Chưa làm' : m.done ? 'Đã nộp' : 'Đã làm một phần';
};
const mockBack = () =>
  PG.mock[mockSet(st.mk)]
    ? `<button class="rs" data-a="mrev"><span><b>Xem lại phần đã nộp của Mock ${st.mk + 1}</b><small>Xem đáp án và chấm essay</small></span>${ic('go')}</button>`
    : '';

/* ---------- hồ sơ: tài khoản ---------- */
const accountRows = (row) => {
  const u = RB.cloud && RB.login();
  if (!u) return '';
  return `<h3 class="gt">Tài khoản</h3><section class="cd set">${row('user', 'Google', u.google ? 'Đã kết nối' : 'Chưa kết nối', u.google ? '' : 'gcon')}${row('redo', 'Đồng bộ', `<span id="sst">${esc(RB.syncState())}</span>`, 'syncnow')}<button class="sr red" data-a="signout">${ic('out')}<span>Đăng xuất</span></button></section>`;
};
Object.assign(A, {
  gcon: () => RB.google(),
  syncnow: () => RB.syncNow(),
  signout: () => RB.logout(),
});

/* Lịch Google của riêng người đăng nhập (bảng calendar), không nằm trong dữ liệu học dùng chung */
window.applyCal = (c) => {
  if (!c || !c.raw) return;
  P.cals = c.cals;
  setEv(
    c.raw.flatMap((e) => fromG(e, e.cal)),
    +new Date(c.at),
  );
};

/* Kết quả mỗi lần hỏi Google (calendar.js gọi). data là null khi lịch không đổi */
window.L3calendar = (linked, data, err) => {
  const was = `${P.linked}|${P.err || ''}`;
  P.linked = linked;
  P.err = err || null;
  if (data) window.applyCal(data);
  if (linked) P.sync = Date.now();
  const line = $('.syn1');
  if (line) line.outerHTML = syncB();
  else if (!data && was !== `${P.linked}|${P.err || ''}` && st.view === 'cal') draw(0);
};
/* Các buổi tự học 8 tuần tới, để ghi vào lịch "CFA Study". Chỉ gửi sau khi đã cài đặt lịch học */
window.L3sessions = () => {
  if (!live || !PG.plan) return null;
  const out = PL().out,
    sessions = [];
  let until = P.today;
  for (let i = 0; i < 56; i++) {
    const d = addD(P.today, i),
      o = out[d];
    until = d;
    if (!o || o.s == null || !o.items.length) continue;
    const names = o.items.map((t) => tname(t));
    const day = {
      title: `Tự học CFA: ${names[0][0]}${names.length > 1 ? `, +${names.length - 1}` : ''}`,
      desc: names.map(([a, b]) => (b ? `${a}. ${b}` : a)).join('\n'),
    };
    /* buổi chia khối: mỗi khối một sự kiện, khối sau thêm đuôi vào id */
    (o.bl || [[o.s, o.m]]).forEach(([s, m], j) =>
      sessions.push({ d, s, m, ...(j && { p: 'b' + j }), ...day }),
    );
  }
  return { sessions, until };
};
A.gcal = () => RB.connectCalendar();

/* ---------- từ tiến độ đã lưu sang giao diện ---------- */
function hydrate() {
  RD.clear();
  Object.keys(PG.rd || {}).forEach((k) => RD.add(k));
  Object.keys(PG.learned || {}).forEach((id) => LS(id).forEach((_, i) => RD.add(key(id, i))));
  Object.keys(HLS).forEach((k) => delete HLS[k]);
  Object.entries(PG.hl || {}).forEach(([k, x]) => (HLS[k] = x.v.map((r) => [...r])));
  Object.keys(st.iq).forEach((k) => delete st.iq[k]);
  Object.entries(PG.ans).forEach(([id, a]) => {
    if (a.c && QQ[id]) st.iq[id] = a.c;
  });
  Object.entries(PG.ed || {}).forEach(([k, x]) => {
    const [id, i] = k.split(':');
    if (!LS(id)[i]) return;
    const orig = ORG[k] || rawOf(id, +i);
    if (x.v === null) {
      if (k in ORG) keep1(id, +i, ORG[k]);
      return;
    }
    const src = srcs(orig),
      t = document.createElement('template');
    t.innerHTML = x.v.replace(/src="org:(\d+)"/g, (_, n) => `src="${src[n] || ''}"`);
    clean(t.content);
    keep1(id, +i, t.innerHTML);
  });
  const c = PG.plan || {};
  for (const f of ['min', 'win', 'sub', 'td', 'tt', 'off', 'extra'])
    if (c[f] !== undefined) P[f] = JSON.parse(JSON.stringify(c[f]));
  P.exam = c.exam || PG.exam || P.exam;
  if ((c.xm || '') !== (P.xm || '')) {
    P.xm = c.xm || '';
    pickEx();
  } else if (P.xm) P.exam = P.xm;
  P.ov = JSON.parse(JSON.stringify(c.ov || {}));
  P.my = JSON.parse(JSON.stringify(c.my || []));
  P.wd = JSON.parse(JSON.stringify(c.wd || null));
  P.at = { ...c.at };
  mix();
  P.dn = {};
  Object.values(PG.dn || {}).forEach((x) => (P.dn[x.d] = P.dn[x.d] || []).push(x.task));
  const r = PG.run;
  st.saved =
    r && r.v === 2 && r.ids.every((id) => QQ[id])
      ? {
          title: r.title,
          list: r.ids.map((id) => QQ[id]),
          i: r.i,
          ans: { ...r.ans },
          fl: { ...r.fl },
          left: r.left,
          total: r.total,
          mi: r.mi,
          exam: 1,
          r: [],
          cut: {},
        }
      : null;
  st.th = PG.th || 'light';
  const last = Object.entries(PG.at || {}).sort((a, b) => b[1].t - a[1].t)[0];
  if (last && ML[last[0]] && st.view !== 'note') {
    st.lo = last[0];
    st.ls = ML[last[0]].s;
  }
  PLC = null;
}

/* ---------- ghi thay đổi của giao diện vào tiến độ ---------- */
let planOn = false;
function persist() {
  if (!live) return;
  let ch = false;
  const now = Date.now();
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const map = (f) => (PG[f] = PG[f] || {});
  const put = (f, k, v) => {
    const m = map(f);
    if (v === undefined) {
      if (k in m) {
        delete m[k];
        ch = true;
      }
    } else if (!same(m[k], v)) {
      m[k] = v;
      ch = true;
    }
  };
  RD.forEach((k) => {
    if (!(k in map('rd'))) put('rd', k, now);
  });
  Object.keys(map('rd')).forEach((k) => {
    if (!RD.has(k)) put('rd', k);
  });
  LM.forEach((l) => {
    const full = LS(l.id).length && rdn(l.id) === LS(l.id).length;
    if (full && !map('learned')[l.id]) put('learned', l.id, now);
    if (!full && map('learned')[l.id]) put('learned', l.id);
  });
  Object.entries(HLS).forEach(([k, v]) => {
    const o = map('hl')[k];
    if (!same(o ? o.v : [], v)) put('hl', k, { t: now, v: v.map((r) => [...r]) });
  });
  Object.keys(EDT).forEach((k) => {
    const v = pack(k),
      o = map('ed')[k];
    if (!o || o.v !== v) put('ed', k, { t: now, v });
  });
  Object.entries(map('ed')).forEach(([k, o]) => {
    const [id, i] = k.split(':'); // mục không còn trong bài thì giữ bản sửa, đừng đánh dấu đã xóa
    if (o.v !== null && !(k in EDT) && LS(id)[i]) put('ed', k, { t: now, v: null });
  });
  if (S && S.exam)
    S.list.forEach((q, i) => {
      if (!q.o) put('txt', q.id, S.ans[q.id] || undefined);
      put('flag', q.id, S.fl && S.fl[i] ? 1 : undefined);
    });
  if (st.view === 'note') {
    const o = map('at')[st.lm];
    if (!o || o.i !== st.les) put('at', st.lm, { t: now, i: st.les });
  }
  if (planOn || PG.plan) {
    const c = JSON.parse(
      JSON.stringify({
        min: P.min,
        win: P.win,
        sub: P.sub,
        td: P.td,
        tt: P.tt,
        off: P.off,
        ...(Object.keys(P.ov).length && { ov: P.ov }),
        ...(P.my.length && { my: P.my }),
        ...(P.wd && { wd: P.wd }),
        ...(Object.keys(P.at).length && { at: P.at }),
        extra: P.extra,
        exam: P.exam,
        ...(P.xm && { xm: P.xm }),
      }),
    );
    const { t, ...old } = PG.plan || {};
    if (st.view !== 'setup' && !same(old, c)) {
      PG.plan = { t: now, ...c };
      ch = true;
    }
  }
  if (PG.th !== st.th && (PG.th || st.th !== 'light')) {
    PG.th = st.th;
    ch = true;
  }
  const dn = {};
  Object.entries(P.dn).forEach(([d, L]) =>
    L.forEach((t) => (dn[`${d}|${t.k}|${t.id || ''}|${t.i ?? ''}`] = { d, task: t })),
  );
  Object.entries(dn).forEach(([k, v]) => put('dn', k, v));
  Object.keys(map('dn')).forEach((k) => {
    if (!dn[k] && k.startsWith(P.today)) put('dn', k);
  });
  const run = S && S.exam && st.view === 'q' ? S : st.saved;
  if (run) {
    const v = {
      v: 2,
      title: run.title,
      ids: run.list.map((q) => q.id),
      i: run.i,
      ans: { ...run.ans },
      fl: { ...(run.fl || {}) },
      left: run.left,
      total: run.total,
      mi: run.mi,
    };
    if (!same(PG.run, v)) {
      PG.run = v;
      ch = true;
    }
  } else if (PG.run && PG.run.v === 2) {
    delete PG.run;
    ch = true;
  }
  RB.app.sess = S && st.view === 'q' ? { mock: null } : null;
  return !ch || RB.save();
}
function record(q, c, sure) {
  if (!c || !q.a) return;
  const o = PG.ans[q.id] || {},
    ok = c === q.a;
  PG.ans[q.id] = { ...o, c, w: o.w || !ok, cleared: ok, t: Date.now(), sure };
  RB.mday();
  RB.save();
}

{
  const f = submit;
  submit = (sure) => {
    if (st.sel && !S.r[S.i]) record(cur(), st.sel, sure);
    f(sure);
  };
}
{
  const f = A.ians;
  A.ians = (id, L, i) => {
    record(QQ[id], L, true);
    f(id, L, i);
  };
}
{
  const f = A.why;
  A.why = (w) => {
    f(w);
    const a = PG.ans[cur().id];
    if (a) {
      a.why = w;
      a.t = Date.now();
      RB.save();
    }
  };
}
{
  const f = A.hand;
  A.hand = () => {
    if (!S) return;
    const s = S;
    s.list.forEach((q) => record(q, s.ans[q.id], true));
    if (s.mi !== undefined) {
      const k = mockSet(s.mi),
        old = PG.mock[k] || { pick: {} },
        pick = { ...old.pick };
      s.list.forEach((q) => {
        if (q.o && s.ans[q.id]) pick[q.id] = s.ans[q.id];
        if (!q.o && s.ans[q.id]) PG.txt[q.id] = s.ans[q.id];
      });
      PG.mock[k] = { sec: (old.sec || 0) + Math.max(0, (s.total || 0) - s.left), done: true, pos: 0, pick };
      RB.save();
    }
    st.saved = null;
    f();
  };
}
{
  const f = A.mstart;
  A.mstart = (...a) => {
    f(...a);
    if (S) {
      S.mi = st.mk;
      S.total = S.left;
    }
  };
}
A.mrev = () => {
  const list = MK[st.mk].items,
    m = PG.mock[mockSet(st.mk)],
    ans = {};
  list.forEach((q) => (ans[q.id] = q.o ? m.pick[q.id] : PG.txt[q.id]));
  S = {
    list,
    title: `Mock ${st.mk + 1}`,
    i: 0,
    cut: {},
    ans,
    rep: 1,
    exam: 0,
    r: list.map((q) =>
      q.o
        ? { c: ans[q.id], ok: ans[q.id] === q.a, sure: true, blank: !ans[q.id] }
        : { es: 1, c: ans[q.id], sure: true },
    ),
  };
  st.view = 'rep';
  draw(1);
};
{
  const f = A.tick;
  A.tick = (...a) => {
    f(...a);
    const box = $('.tk2');
    if (!box || !S) return;
    const pts = $$('button.on', box).reduce((n, b) => {
      const i = b.querySelector('i');
      return n + (i ? +i.textContent : parseFloat(b.textContent) || 0);
    }, 0);
    const q = cur();
    PG.score[q.id] = Math.min(q.p, pts);
    RB.save();
  };
}
{
  const f = save1;
  save1 = () => {
    planOn = true;
    f();
    persist();
  };
}
{
  const d0 = draw;
  draw = (en, c) => {
    refresh();
    d0(en, c);
  };
}

let pt = 0;
const soon = () => {
  clearTimeout(pt);
  pt = setTimeout(persist, 0);
};
for (const ev of ['click', 'change', 'keyup', 'pointerup']) document.addEventListener(ev, soon);
setInterval(persist, 4000);
addEventListener('pagehide', persist);
document.addEventListener('visibilitychange', () => document.hidden && persist());

/* Nút Back của máy lùi một bước trong app thay vì thoát app. Ngoài Tổng quan luôn có sẵn một mục lịch sử để lùi vào. */
const root = () =>
  (st.view === 'home' && !$('#zv').className && !$('#sd').className && !$('#dlg').className) ||
  st.view === 'setup';
const guard = () => {
  if (!root() && !history.state) history.pushState(1, '');
};
addEventListener('popstate', () => {
  if (root()) return history.back();
  if ($('#zv').className) A.shut();
  else if ($('#dlg').className) shutD();
  else if (st.view === 'learn' && !wide() && st.lo) A.pl0();
  else A.back();
  guard();
});
document.addEventListener('click', () => guard());

/* app để qua đêm vẫn giữ "hôm nay" cũ: mở lại vào ngày khác thì nạp lại */
const openedOn = iso(new Date());
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && iso(new Date()) !== openedOn && st.view !== 'q' && !st.ed) location.reload();
});

window.L3start = () => {
  hydrate();
  window.applyCal(D.CAL);
  live = true;
  if (persist() !== false) localStorage.removeItem(EKEY);
  /* Vừa nhận tiến độ từ máy khác: luôn nạp lại ngay, kể cả khi không vẽ lại. Nếu không,
     lần ghi sau sẽ tưởng những bài máy kia vừa đọc hay sửa là đã bị xóa ở máy này. */
  RB.app.redraw = () => {
    hydrate();
    if (st.view === 'q' || st.view === 'note') return;
    if (st.view === 'setup') {
      if (PG.plan) {
        st.view = 'home';
        draw(1);
      }
      return;
    }
    draw(0);
  };
  st.view = PG.plan ? 'home' : 'setup';
  st.su = 0;
  paint();
  draw(1);
};
let rw;
addEventListener('resize', () => {
  clearTimeout(rw);
  rw = setTimeout(() => {
    if (['home', 'cal'].includes(st.view)) draw(0);
  }, 120);
});
