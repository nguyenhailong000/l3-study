/* Nối giao diện với dữ liệu thật: tiến độ lấy từ kho cũ (khóa cfa3app-v1, đồng bộ qua account.js),
   mọi thay đổi được ghi lại vào đó. Tên trường phải khớp src/js/merge.js. */
const RB = window.L3B, PG = RB.S;
let RS = { done: 0, total: 0, acc: 0, days: 0, mocks: 0 };
let DAYS = {}, live = false;
const dayKey = (t) => iso(new Date(t));
const allQ = Object.values(QQ);
const stateOf = (q) => (RB.isWrong(q) ? 'no' : RB.res(q) === true ? 'ok' : 'new');
const mockSet = (i) => D.SETS.indexOf(MK[i]);

/* ---------- số liệu, tính lại trước mỗi lần vẽ ---------- */
function refresh() {
  let done = 0, ok = 0, total = 0;
  LM.forEach((l) => {
    const L = BYLM[l.id] || [];
    let a = 0, b = 0;
    L.forEach((q) => { const r = RB.res(q); if (r !== null) done++; if (r === true) { a++; ok++; } if (RB.isWrong(q)) b++; });
    total += L.length;
    l.ok = L.length ? Math.floor((a * 100) / L.length) : 0;
    l.no = L.length ? Math.ceil((b * 100) / L.length) : 0;
  });
  const today = iso(new Date());
  WRONG.splice(0, WRONG.length, ...allQ.filter((q) => q.l[0] && ML[q.l[0][0]] && RB.isWrong(q)).map((q) => { const a = PG.ans[q.id] || {}; return { q, l: ML[q.l[0][0]], w: a.why || 'Chưa chọn lý do', due: a.t && dayKey(a.t) >= today ? 1 : 0 }; }));
  DAYS = {};
  const mark = (d) => (DAYS[d] = (DAYS[d] || 0) + 1);
  const seen = {};
  Object.entries(PG.ans).forEach(([id, a]) => { const q = QQ[id]; if (!a.t || !q) return; const d = dayKey(a.t); mark(d); if (!q.l[0] || !ML[q.l[0][0]]) return; const k = d + q.l[0][0], x = (seen[k] = seen[k] || { t: 0, d, id: q.l[0][0], n: 0, ok: 0 }); x.n++; if (a.c === q.a) x.ok++; x.t = Math.max(x.t, a.t); });
  Object.entries(PG.rd || {}).forEach(([k, t]) => { mark(dayKey(t)); seen[k] = { t, d: dayKey(t), rd: k }; });
  Object.keys(PG.days || {}).forEach((k) => { const [y, m, d] = k.split('-').map(Number), x = `${y}-${pad(m)}-${pad(d)}`; DAYS[x] = DAYS[x] || 1; });
  ACT.splice(0, ACT.length, ...Object.values(seen).sort((a, b) => b.t - a.t).slice(0, 5).flatMap((x) => {
    const when = x.d === today ? 'Hôm nay' : dm(x.d);
    if (!x.rd) return [['bank', `Question bank, ${ML[x.id].t}`, `${x.n} câu`, when, `${x.ok}/${x.n}`, `pl:${x.id}`]];
    const [id, i] = x.rd.split(':');
    return ML[id] && LS(id)[i] ? [['book', LS(id)[i].t, `${SUB[ML[id].s].n}, LM${ML[id].n}`, when, '', `les:${id}:${i}`]] : [];
  }));
  RS = { done, total, acc: done ? Math.round((ok * 100) / done) : 0, days: Object.keys(DAYS).length, mocks: MK.filter((_, i) => (PG.mock[mockSet(i)] || {}).done).length };
  STREAK = RB.streak();
  const ticked = {};
  Object.values(P.dn).flat().forEach((t) => (t.L || [t]).forEach((x) => { if (x.k === 'q') { const k = key(x.id, x.i); ticked[k] = (ticked[k] || 0) + x.n; } }));
  LM.forEach((l) => LS(l.id).forEach((_, i) => { const k = key(l.id, i); QD[k] = Math.max(ticked[k] || 0, QL[l.id][i].filter((q) => RB.res(q) !== null).length); }));
}
const dayLevel = (ago) => { const n = DAYS[addD(iso(new Date()), -ago)] || 0; return !n ? 0 : n < 10 ? 3 : n < 30 ? 4 : 5; };
const done7 = (i) => !!DAYS[addD(iso(new Date()), i - TODAY)];
const mockState = (i) => { const m = PG.mock[mockSet(i)]; return !m ? 'Chưa làm' : m.done ? 'Đã nộp' : 'Đã làm một phần'; };
const mockBack = () => (PG.mock[mockSet(st.mk)] ? `<button class="rs" data-a="mrev"><span><b>Xem lại phần đã nộp của Mock ${st.mk + 1}</b><small>Xem đáp án và chấm essay</small></span>${ic('go')}</button>` : '');

/* ---------- hồ sơ: tài khoản và dữ liệu ---------- */
const accountBox = () => `<div class="acct">${RB.accountCard()}<div class="card"><h2>Sao lưu</h2><p class="sm mut">Tải tiến độ ra một file, hoặc gộp tiến độ từ file sao lưu.</p><div class="row"><button data-a="bkout">Tải file sao lưu</button><label class="sm">Nạp và gộp <input type="file" id="bkin" accept=".json"></label><button data-a="bkwipe">Xóa toàn bộ tiến độ</button></div></div>${RB.isGuest() ? '' : `<div class="card"><h2>Note từ Obsidian</h2><p class="sm mut">Chọn thư mục CFA L3 trong vault. App chỉ đọc.</p><div class="row">${window.showDirectoryPicker ? '<button data-a="obs">Chọn thư mục vault</button>' : ''}<label class="sm">Chọn thư mục <input type="file" id="fold" webkitdirectory></label><label class="sm">Nạp file dữ liệu <input type="file" id="pdata" accept=".json,application/json"></label></div></div>`}</div>`;
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'fold') RB.sync([...t.files].map((f) => ({ path: f.webkitRelativePath, file: f })));
  if (t.id === 'pdata' && window.loadData) window.loadData(t.files[0]);
  if (t.id === 'bkin') t.files[0].text().then((x) => { const o = JSON.parse(x); if (!o.ans) throw 0; RB.merge(o); RB.save(); hydrate(); draw(0); RB.toast('Đã gộp tiến độ từ file.'); }).catch(() => RB.toast('File không đúng định dạng sao lưu.'));
});
Object.assign(A, {
  obs: () => RB.pick(false),
  bkout: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(PG)], { type: 'application/json' })); a.download = `cfa-l3-progress-${iso(new Date())}.json`; a.click(); },
  bkwipe: async () => {
    if (!confirm(`Xóa hết tiến độ, câu sai và đánh dấu${RB.login() ? ' trên mọi máy đang dùng tài khoản này' : ''}?`)) return;
    try { live = false; await RB.wipe(); localStorage.removeItem(RB.KEY); localStorage.removeItem('l3-note-edits-mau'); location.reload(); }
    catch (x) { live = true; RB.toast('Chưa xóa gì, vì không xóa được trên tài khoản: ' + x.message); }
  },
});

/* ---------- từ tiến độ đã lưu sang giao diện ---------- */
function hydrate() {
  RD.clear();
  Object.keys(PG.rd || {}).forEach((k) => RD.add(k));
  Object.keys(PG.learned || {}).forEach((id) => LS(id).forEach((_, i) => RD.add(key(id, i))));
  Object.keys(HLS).forEach((k) => delete HLS[k]);
  Object.entries(PG.hl || {}).forEach(([k, x]) => (HLS[k] = x.v.map((r) => [...r])));
  Object.keys(st.iq).forEach((k) => delete st.iq[k]);
  Object.entries(PG.ans).forEach(([id, a]) => { if (a.c && QQ[id]) st.iq[id] = a.c; });
  Object.entries(PG.ed || {}).forEach(([k, x]) => {
    const [id, i] = k.split(':');
    if (!LS(id)[i]) return;
    const orig = ORG[k] || rawOf(id, +i);
    if (x.v === null) { if (k in ORG) keep1(id, +i, ORG[k]); return; }
    const src = srcs(orig), t = document.createElement('template');
    t.innerHTML = x.v.replace(/src="org:(\d+)"/g, (_, n) => `src="${src[n] || ''}"`);
    clean(t.content);
    keep1(id, +i, t.innerHTML);
  });
  const c = PG.plan || {};
  for (const f of ['min', 'win', 'sub', 'td', 'tt', 'off', 'extra']) if (c[f] !== undefined) P[f] = JSON.parse(JSON.stringify(c[f]));
  P.exam = c.exam || PG.exam || P.exam;
  P.dn = {};
  Object.values(PG.dn || {}).forEach((x) => (P.dn[x.d] = P.dn[x.d] || []).push(x.task));
  const r = PG.run;
  st.saved = r && r.v === 2 && r.ids.every((id) => QQ[id]) ? { title: r.title, list: r.ids.map((id) => QQ[id]), i: r.i, ans: { ...r.ans }, fl: { ...r.fl }, left: r.left, total: r.total, mi: r.mi, exam: 1, r: [], cut: {} } : null;
  st.th = PG.plan || PG.dark ? (PG.dark ? 'dark' : 'light') : 'dark';
  const last = Object.entries(PG.at || {}).sort((a, b) => b[1].t - a[1].t)[0];
  if (last && ML[last[0]] && st.view !== 'note') { st.lo = last[0]; st.ls = ML[last[0]].s; }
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
  const put = (f, k, v) => { const m = map(f); if (v === undefined) { if (k in m) { delete m[k]; ch = true; } } else if (!same(m[k], v)) { m[k] = v; ch = true; } };
  RD.forEach((k) => { if (!(k in map('rd'))) put('rd', k, now); });
  Object.keys(map('rd')).forEach((k) => { if (!RD.has(k)) put('rd', k); });
  LM.forEach((l) => { const full = LS(l.id).length && rdn(l.id) === LS(l.id).length; if (full && !map('learned')[l.id]) put('learned', l.id, now); if (!full && map('learned')[l.id]) put('learned', l.id); });
  Object.entries(HLS).forEach(([k, v]) => { const o = map('hl')[k]; if (!same(o ? o.v : [], v)) put('hl', k, { t: now, v: v.map((r) => [...r]) }); });
  Object.keys(EDT).forEach((k) => { const v = pack(k), o = map('ed')[k]; if (!o || o.v !== v) put('ed', k, { t: now, v }); });
  Object.entries(map('ed')).forEach(([k, o]) => { if (o.v !== null && !(k in EDT)) put('ed', k, { t: now, v: null }); });
  if (S && S.exam) S.list.forEach((q, i) => { if (!q.o) put('txt', q.id, S.ans[q.id] || undefined); put('flag', q.id, S.fl && S.fl[i] ? 1 : undefined); });
  if (st.view === 'note') { const o = map('at')[st.lm]; if (!o || o.i !== st.les) put('at', st.lm, { t: now, i: st.les }); }
  if (planOn || PG.plan) {
    const c = JSON.parse(JSON.stringify({ min: P.min, win: P.win, sub: P.sub, td: P.td, tt: P.tt, off: P.off, extra: P.extra, exam: P.exam }));
    const { t, ...old } = PG.plan || {};
    if (st.view !== 'setup' && !same(old, c)) { PG.plan = { t: now, ...c }; ch = true; }
    if (PG.plan && !!PG.dark !== dark()) { PG.dark = dark(); ch = true; }
  }
  const dn = {};
  Object.entries(P.dn).forEach(([d, L]) => L.forEach((t) => (dn[`${d}|${t.k}|${t.id || ''}|${t.i ?? ''}`] = { d, task: t })));
  Object.entries(dn).forEach(([k, v]) => put('dn', k, v));
  Object.keys(map('dn')).forEach((k) => { if (!dn[k] && k.startsWith(P.today)) put('dn', k); });
  const run = S && S.exam && st.view === 'q' ? S : st.saved;
  if (run) {
    const v = { v: 2, title: run.title, ids: run.list.map((q) => q.id), i: run.i, ans: { ...run.ans }, fl: { ...(run.fl || {}) }, left: run.left, total: run.total, mi: run.mi };
    if (!same(PG.run, v)) { PG.run = v; ch = true; }
  } else if (PG.run && PG.run.v === 2) { delete PG.run; ch = true; }
  RB.app.sess = S && st.view === 'q' ? { mock: null } : null;
  if (ch) RB.save();
}
function record(q, c, sure) {
  if (!c || !q.a) return;
  const o = PG.ans[q.id] || {}, ok = c === q.a;
  PG.ans[q.id] = { ...o, c, w: o.w || !ok, cleared: ok, t: Date.now(), sure };
  RB.mday();
  RB.save();
}

{ const f = submit; submit = (sure) => { if (st.sel && !S.r[S.i]) record(cur(), st.sel, sure); f(sure); }; }
{ const f = A.ians; A.ians = (id, L, i) => { record(QQ[id], L, true); f(id, L, i); }; }
{ const f = A.why; A.why = (w) => { f(w); const a = PG.ans[cur().id]; if (a) { a.why = w; a.t = Date.now(); RB.save(); } }; }
{ const f = A.hand; A.hand = () => {
  if (!S) return;
  const s = S;
  s.list.forEach((q) => record(q, s.ans[q.id], true));
  if (s.mi !== undefined) {
    const k = mockSet(s.mi), old = PG.mock[k] || { pick: {} }, pick = { ...old.pick };
    s.list.forEach((q) => { if (q.o && s.ans[q.id]) pick[q.id] = s.ans[q.id]; if (!q.o && s.ans[q.id]) (PG.txt[q.id] = s.ans[q.id]); });
    PG.mock[k] = { sec: (old.sec || 0) + Math.max(0, (s.total || 0) - s.left), done: true, pos: 0, pick };
    RB.save();
  }
  st.saved = null;
  f();
}; }
{ const f = A.mstart; A.mstart = (...a) => { f(...a); if (S) { S.mi = st.mk; S.total = S.left; } }; }
A.mrev = () => {
  const list = MK[st.mk].items, m = PG.mock[mockSet(st.mk)], ans = {};
  list.forEach((q) => (ans[q.id] = q.o ? m.pick[q.id] : PG.txt[q.id]));
  S = { list, title: `Mock ${st.mk + 1}`, i: 0, cut: {}, ans, rep: 1, exam: 0, r: list.map((q) => (q.o ? { c: ans[q.id], ok: ans[q.id] === q.a, sure: true, blank: !ans[q.id] } : { es: 1, c: ans[q.id], sure: true })) };
  st.view = 'rep';
  draw(1);
};
{ const f = A.tick; A.tick = (...a) => {
  f(...a);
  const box = $('.tk2'); if (!box || !S) return;
  const pts = $$('button.on', box).reduce((n, b) => { const i = b.querySelector('i'); return n + (i ? +i.textContent : parseFloat(b.textContent) || 0); }, 0);
  const q = cur(); PG.score[q.id] = Math.min(q.p, pts); RB.save();
}; }
{ const f = save1; save1 = () => { planOn = true; f(); persist(); }; }
{ const d0 = draw; draw = (en, c) => { refresh(); d0(en, c); if (st.view === 'me') RB.wireAccount(() => draw(0)); }; }

let pt = 0;
const soon = () => { clearTimeout(pt); pt = setTimeout(persist, 0); };
for (const ev of ['click', 'change', 'keyup', 'pointerup']) document.addEventListener(ev, soon);
setInterval(persist, 4000);
addEventListener('pagehide', persist);
document.addEventListener('visibilitychange', () => document.hidden && persist());

window.L3start = () => {
  hydrate();
  live = true;
  /* Vừa nhận tiến độ từ máy khác: luôn nạp lại ngay, kể cả khi không vẽ lại. Nếu không,
     lần ghi sau sẽ tưởng những bài máy kia vừa đọc hay sửa là đã bị xóa ở máy này. */
  RB.app.redraw = () => {
    hydrate();
    if (st.view === 'q' || st.view === 'note') return;
    if (st.view === 'setup') {
      if (PG.plan) { st.view = 'home'; draw(1); }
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
addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(() => { if (['home', 'cal'].includes(st.view)) draw(0); }, 120); });
