/* ---------- Kiểu B: Bản đồ nhiệt ---------- */
Object.assign(I, {
  fire: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1-3-1-5 2-9.500z',
  cap: 'M3 9l9-5 9 5-9 5zM7 11.500v5c3 2.500 7 2.500 10 0v-5',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-5 15-5 16 0',
  flag: 'M6 21V4h12l-3 4 3 4H6',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  bank: 'M5 4h14v16H5zM9 9h6M9 13h6',
  sum: 'M17 5H7l6 7-6 7h10',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M19 5l-1.500 1.500M6.500 17.500L5 19',
  moon: 'M20 14A8.500 8.500 0 0 1 10 4a8.500 8.500 0 1 0 10 10z',
  bar: 'M5 20V11M12 20V4M19 20v-6',
  mark: 'M4 20h7M14 4l6 6-8 7H8v-4z',
  size: 'M3 19L8 6l5 13M5 14h6M15 19l3-8 3 8M16 16h4',
  pause: 'M8 5v14M16 5v14',
  down: 'M6 9l6 7 6-7',
  out: 'M10 4H5v16h5M14 8l5 4-5 4M19 12H9',
});
const G =
  '<svg viewBox="0 0 18 18" width="20" height="20" aria-hidden="true"><path fill="#4285F4" d="M17.64 9.200c0-.64-.06-1.250-.16-1.840H9v3.480h4.840a4.140 4.140 0 0 1-1.800 2.720v2.260h2.920c1.700-1.570 2.680-3.880 2.680-6.620z"/><path fill="#34A853" d="M9 18c2.430 0 4.470-.8 5.960-2.180l-2.920-2.260c-.8.54-1.840.86-3.040.86-2.340 0-4.330-1.580-5.040-3.710H.96v2.330A9 9 0 0 0 9 18z"/><path fill="#FBBC05" d="M3.960 10.710a5.400 5.400 0 0 1 0-3.420V4.960H.96a9 9 0 0 0 0 8.080z"/><path fill="#EA4335" d="M9 3.580c1.320 0 2.510.45 3.440 1.350l2.580-2.580A9 9 0 0 0 .96 4.960l3 2.330C4.670 5.160 6.660 3.580 9 3.580z"/></svg>';
const vname = (s) =>
  esc(s.replace(/[\p{Extended_Pictographic}\uFE0F]+\s*/gu, '').replace(/^((\d+\.)+\d*|[A-Z]\.)\s+/, ''));
const vig = (q) =>
  q.v
    ? `<section class="vg scr2" data-v="${q.v}"><div class="qx vx" data-h="v:${q.v}">${D.VIG[q.v]}</div></section>`
    : '';
const verdict = (q, r) =>
  r.es
    ? 'Guideline answer'
    : r.blank
      ? `Bỏ trống, đáp án là ${q.a}`
      : r.ok
        ? r.sure
          ? 'Đúng rồi'
          : 'Đoán đúng'
        : `Đáp án là ${q.a}`;
const after3 = (r) =>
  r.es
    ? `Câu này ${cur().p} điểm`
    : r.ok
      ? r.sure
        ? 'Ôn lại sau 21 ngày'
        : 'Đoán đúng nên vẫn ôn lại sau 3 ngày'
      : 'Vào mục Câu sai, ôn lại ngày mai';
const plan = () =>
  ({
    15: [['Ôn câu sai', '8 câu, trộn 4 môn', 12, 'day']],
    45: [
      ['Ôn câu sai', '8 câu, trộn 4 môn', 12, 'day'],
      ['Đọc LM3', ML.AA3.t, 21, 'lm:AA3'],
      ['Một item set', '4 câu, 12 điểm', 12, 'set:AA1'],
    ],
    90: [
      ['Ôn câu sai', '8 câu, trộn 4 môn', 12, 'day'],
      ['Đọc LM3', ML.AA3.t, 40, 'lm:AA3'],
      ['Một item set', '4 câu, 12 điểm', 12, 'set:AA1'],
      ['Câu lẻ', '6 câu, Capital Market Expectations', 14, 'quiz:AA1'],
    ],
  })[st.min];
const mins = () =>
  `<div class="mn" role="group" aria-label="Bạn có bao lâu">${[15, 45, 90].map((m) => `<button data-a="min:${m}" class="${st.min === m ? 'on' : ''}">${m} phút</button>`).join('')}</div>`;
function squar(items, x, y, w, h) {
  const out = [],
    sum = items.reduce((n, i) => n + i.p, 0);
  let a = [...items].sort((m, n) => n.p - m.p).map((i) => ({ i, s: (i.p / sum) * w * h }));
  while (a.length) {
    const sh = Math.min(w, h);
    let row = [],
      best = 1e9;
    while (a.length) {
      const t = [...row, a[0]],
        s = t.reduce((n, k) => n + k.s, 0),
        r = Math.max(...t.map((k) => Math.max((sh * sh * k.s) / (s * s), (s * s) / (sh * sh * k.s))));
      if (r > best) break;
      best = r;
      row = t;
      a.shift();
    }
    const s = row.reduce((n, k) => n + k.s, 0),
      th = s / sh;
    let o = 0;
    row.forEach((k) => {
      const len = k.s / th;
      out.push(w >= h ? { ...k.i, x, y: y + o, w: th, h: len } : { ...k.i, x: x + o, y, w: len, h: th });
      o += len;
    });
    if (w >= h) {
      x += th;
      w -= th;
    } else {
      y += th;
      h -= th;
    }
  }
  return out;
}
const heat = (l) => 'h' + (!l.ok ? 0 : l.ok < 30 ? 1 : l.ok < 45 ? 2 : l.ok < 60 ? 3 : l.ok < 75 ? 4 : 5);
const pct = (s) => Math.round((have(s) / s.p) * 100);
const RAIL = 68;
const WRONG = [];
const DUE = () => WRONG.filter((x) => !x.due).length;

/* ---------- menu: máy tính chi tiết theo cây môn, iPhone 4 mục ---------- */
const item = (a, i, t, on, m = '') =>
  `<button data-a="${a}" class="ri ${on ? 'on' : ''}" ${on ? 'aria-current="page"' : ''}>${ic(i)}<span>${t}</span>${m}</button>`;
const UN = esc(CFG.n || 'Bạn'); // tên lấy từ tài khoản Google
st.rx = false; // menu đang mở hay thu gọn
const rail = () => {
  const v = st.view,
    p = (v === 'prac' && st.pt) || (v === 'pre' && 'mock'),
    due = DUE();
  const nr = (a, i, t, on, m = '') =>
    `<button data-a="${a}" class="nr ${on ? 'on' : ''}" aria-label="${t}" ${on ? 'aria-current="page"' : ''}><i class="ri1">${ic(i)}</i><span>${t}</span>${m}</button>`;
  return `<div class="rail ${st.rx ? 'open' : ''}"><i class="rbg"></i><nav class="rn" aria-label="Menu"><div class="nr lg3"><i class="ri1">L3</i><span>L3 Study</span></div><hr>${nr('go:home', 'home', 'Tổng quan', v === 'home')}${nr('go:cal', 'cal', 'Lịch học', v === 'cal')}<hr>${nr('learn:', 'cap', 'Học', v === 'note' || v === 'learn')}${nr('go:form', 'sum', 'Công thức', v === 'form')}<hr>${nr('prac:bank', 'bank', 'Question bank', p === 'bank')}${nr('prac:mock', 'clock', 'Mock exam', p === 'mock')}${nr('prac:err', 'redo', 'Câu sai', p === 'err', due ? `<u></u><em class="n">${due}</em>` : '')}<b></b>${nr('theme', dark() ? 'sun' : 'moon', dark() ? 'Giao diện sáng' : 'Giao diện tối')}<button data-a="go:me" class="nr ${v === 'me' ? 'on' : ''}" aria-label="Hồ sơ"><i class="ri1"><i class="av">${UN[0]}</i></i><span>${UN}</span></button></nav></div>`;
};
/* rê chuột lại gần mép trái thì menu mở, rời đi thì thu lại; chờ một nhịp để lướt ngang không bị giật */
const RO = 248;
let rxT = 0,
  rxW = false;
const setRx = (on) => {
  st.rx = on;
  const r = $('.rail');
  if (r) r.classList.toggle('open', on);
};
const wantRx = (on, ms) => {
  if (on === rxW) return;
  rxW = on;
  clearTimeout(rxT);
  rxT = setTimeout(() => setRx(on), ms);
};
document.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType === 'touch' || !wide() || !$('.rail')) return;
    const free = !e.buttons && !($('#dlg').className || $('#sd').className || $('#zv').className);
    wantRx(rxW ? e.clientX < RO + 14 : free && e.clientX < 82, rxW ? 160 : 60);
  },
  { passive: true },
);
document.documentElement.addEventListener('pointerleave', () => wantRx(false, 160));
/* bàn phím: Tab vào menu thì mở */
document.addEventListener('focusin', (e) => {
  if (!wide()) return;
  if (e.target.closest('.rail') && e.target.matches(':focus-visible')) wantRx(true, 0);
  else if (!e.target.closest('.rail') && e.target.matches(':focus-visible')) wantRx(false, 0);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && st.rx) wantRx(false, 0);
});
const tabs = () => {
  const v = st.view,
    k = { home: 0, cal: 1, learn: 2, note: 2, form: 2, prac: 3, pre: 3, me: 4 }[v];
  return `<nav class="tab">${[
    ['go:home', 'home', 'Tổng quan'],
    ['go:cal', 'cal', 'Lịch'],
    ['learn:', 'cap', 'Học'],
    ['prac:', 'pen', 'Luyện'],
    ['go:me', 'user', 'Hồ sơ'],
  ]
    .map(
      ([a, i, t], n) =>
        `<button data-a="${a}" class="${k === n ? 'on' : ''}">${ic(i)}<span>${t}</span></button>`,
    )
    .join('')}</nav>`;
};
const frame = (body, cls = '', foot = '') =>
  `<div class="fr ${cls}">${rail()}<div class="mainp">${body}</div>${foot}${tabs()}</div>`;
const page = (h, body, cls = '', foot = '') =>
  frame(`<div class="scr pg1 ${cls}"><h1>${h}</h1>${body}</div>`, '', foot);

/* ---------- tổng quan ---------- */
const tree = () => {
  const D1 = wide(),
    W = D1 ? innerWidth - RAIL - 372 : innerWidth - 16,
    H = D1 ? Math.max(430, innerHeight - 250) : 540,
    g = 2;
  return `<div class="tm" style="width:${W}px;height:${H}px">${squar(
    SUB.map((s) => ({ ...s })),
    0,
    0,
    W,
    H,
  )
    .map(
      (s) =>
        `<div class="tg" style="left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px"><span>${s.w < 165 ? s.k : s.n} <b class="n">${have(s)}/${s.p}</b></span>${squar(
          s.lm.map((n) => ML[n.id]),
          g,
          22,
          s.w - 2 * g,
          s.h - 22 - g,
        )
          .map(
            (l) =>
              `<button data-a="lm:${l.id}" data-t="${l.id}" class="${heat(l)}" style="left:${l.x + 1}px;top:${l.y + 1}px;width:${l.w - 2}px;height:${l.h - 2}px;--d:${(s.x + l.x) / W}" aria-label="Mở bài ${s.n} LM${l.n}, ${esc(l.t)}, nắm ${l.ok}%"><b>${l.w < 44 ? '' : 'LM'}${l.n}</b>${l.h > 40 && l.w > 38 ? `<i class="n">${l.ok ? l.ok + '%' : 'mới'}</i>` : ''}${l.w > 118 && l.h > 72 ? `<small>${esc(l.t)}</small>` : ''}</button>`,
          )
          .join('')}</div>`,
    )
    .join('')}</div>`;
};
const info = () => {
  const l = ML[st.tile || next().id];
  return `<p>${SUB[l.s].n}, LM${l.n}</p><h2>${esc(l.t)}</h2><dl><div><dt>Điểm thi</dt><dd class="n">${l.p.toFixed(1).replace('.', ',')}</dd></div><div><dt>Đã nắm</dt><dd class="n">${l.ok}%</dd></div><div><dt>Đang sai</dt><dd class="n">${l.no}%</dd></div><div><dt>Còn lấy được</dt><dd class="n up">+${(l.p * (1 - l.ok / 100)).toFixed(1).replace('.', ',')}</dd></div></dl>`;
};
const ACT = [];
const readN = LM.filter((l) => l.ok).length;
const stats = () =>
  `<div class="stt"><div><span>Điểm đang có</span><b class="n">${total()}<small>/264</small></b></div><div><span>Tuần này</span><b class="n up">${RS.week}</b></div><div><span>Tới kỳ thi</span><b class="n">${Math.ceil(gap(P.today, P.exam) / 7)} tuần</b></div></div>`;
let day = () =>
  `<div class="qu"><div class="qhd"><h3>Buổi học hôm nay</h3>${mins()}</div>${plan()
    .map(
      (p) =>
        `<button data-a="${p[3]}"><b class="n">${p[2]}′</b><span>${p[0]}<small>${esc(p[1])}</small></span>${ic('go')}</button>`,
    )
    .join('')}</div>`;
const gbars = (list, k) =>
  `<i class="gb" aria-hidden="true">${list.map((l) => `<u class="${heat(l)}" ${k ? `style="transform:scaleY(${Math.max(0.06, l.ok / 100)})"` : ''}></u>`).join('')}</i>`;
/* chuỗi ngày học: hôm nay thứ Tư, 6 ngày liền gồm cả hôm nay */
let STREAK = 0;
const DOW = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
  TODAY = (new Date().getDay() + 6) % 7;
const streak = () =>
  `<button class="stk" data-a="go:me" aria-label="${STREAK} ngày học liên tiếp">${ic('fire')}<span><b class="n">${STREAK}</b> ngày liên tiếp</span><i class="wk">${DOW.map((d, i) => `<em class="${done7(i) ? 'y' : ''} ${i === TODAY ? 't' : ''}"><u>${done7(i) ? ic('ok') : ''}</u>${d}</em>`).join('')}</i></button>`;
/* mỗi cột một tuần, mỗi ô một ngày */
const cal = () => {
  const W = wide() ? 26 : 16;
  return `<div class="cal" style="--w:${W}"><div class="cd1">${DOW.map((d, i) => `<span>${i % 2 ? '' : d}</span>`).join('')}</div>${Array.from(
    { length: W },
    (_, w) =>
      `<div>${DOW.map((_, d) => {
        const ago = (W - 1 - w) * 7 + TODAY - d;
        if (ago < 0) return '<i class="nx1"></i>';
        const v = dayLevel(ago);
        return `<i class="h${v} ${ago ? '' : 't'}"></i>`;
      }).join('')}</div>`,
  ).join('')}</div>`;
};
const VIEW = {
  home: () => {
    const n = next(),
      d = DUE();
    return frame(`<div class="scr hs"><header class="gr1"><h1>Chào ${['buổi sáng', 'buổi chiều', 'buổi tối'][+(new Date().getHours() > 11) + +(new Date().getHours() > 17)]}${CFG.n ? ', ' + UN : ''}</h1>${streak()}${stats()}</header>
  <button class="cont" data-a="lm:${n.id}"><span><small>${!RD.size ? 'Bắt đầu' : 'Học tiếp'}, ${SUB[n.s].n} LM${n.n}</small><b>${esc(n.t)}</b></span>${ic('go')}</button>
  <div class="top1"><div class="mp">${tree()}<div class="kg"><span>Chưa học</span>${[0, 1, 2, 3, 4, 5].map((c) => `<i class="h${c}"></i>`).join('')}<span>Đã nắm. Ô to là nhiều điểm, bấm vào để mở bài.</span></div></div><aside><div class="inf">${info()}</div>${day()}</aside></div>
  <section class="more">${!d ? '' : `<button class="ban" data-a="prac:err">${ic('redo')}<span><b>${d} câu sai đến hạn ôn hôm nay</b><small>Ôn đúng hạn để không quên lại, khoảng ${Math.round(d * 1.5)} phút</small></span>${ic('go')}</button>`}
  <article class="cd c1"><h3>${!RD.size ? 'Bắt đầu từ đây' : 'Học tiếp'}</h3><p class="mu">${SUB[n.s].n}, LM${n.n}</p><h2>${esc(n.t)}</h2><ol>${LS(
    n.id,
  )
    .slice(Math.max(0, nextLes(n.id) - 2), Math.max(0, nextLes(n.id) - 2) + 5)
    .map((x) => {
      const k = LS(n.id).indexOf(x);
      return `<li class="${RD.has(key(n.id, k)) ? 'dn1' : k === nextLes(n.id) ? 'now' : ''}">${esc(x.t)}</li>`;
    })
    .join(
      '',
    )}</ol><button class="pr" data-a="lm:${n.id}">${RD.has(key(n.id, 0)) ? 'Đọc tiếp' : 'Đọc bài đầu tiên'}</button></article>
  <article class="cd c2"><div><h3>Bài giảng</h3><p class="mu">Bước 1, đọc hiểu</p><button class="gh" data-a="learn:">Xem bài giảng</button></div>${gbars(LM)}<div class="big"><b class="n">${Math.round((LM.filter((l) => rdn(l.id)).length / 36) * 100)}%</b><small class="n">${LM.filter((l) => rdn(l.id)).length}/36 LM</small></div></article>
  <article class="cd c3"><div><h3>Luyện tập</h3><p class="mu">Bước 2, làm câu hỏi</p><button class="gh" data-a="go:me">Xem phân tích</button></div>${gbars(
    LM.filter((l) => l.ok),
    1,
  )}<div class="big"><b class="n">${RS.acc}%</b><small class="n">${RS.done}/${RS.total} câu</small></div></article>
  <article class="cd c4"><h3>Hoạt động gần đây</h3>${ACT.length ? '' : '<p class="mu">Bài bạn đọc và câu bạn làm sẽ hiện ở đây để mở lại nhanh.</p>'}${ACT.map((a) => `<button class="ac" data-a="${a[5]}">${ic(a[0])}<span>${esc(a[1])}<small>${a[2]}</small></span><time>${a[3]}</time><b class="n">${a[4]}</b></button>`).join('')}</article>
  <div class="c5"><button class="cd lk" data-a="go:form"><span><b>Công thức</b><small>Tất cả công thức trong note, xếp theo từng LM</small></span>${ic('go')}</button><button class="cd lk" data-a="prac:mock"><span><b>Mock exam</b><small>4 đề, đã làm ${RS.mocks}. Nên để Mock 1 tới khi đọc hết 36 LM</small></span>${ic('go')}</button><button class="cd lk" data-a="prac:bank"><span><b>Question bank</b><small>${RS.total - RS.done} câu chưa làm</small></span>${ic('go')}</button></div></section></div>`);
  },

  /* ---------- học ---------- */
  form: () =>
    page(
      'Công thức',
      `<div class="cs hsc su">${SUB.slice(0, 5)
        .map((x, i) => chip('fsub', i, x.n, st.fs === i))
        .join('')}</div><div class="fms"></div>`,
      'fm',
    ),
  /* ---------- luyện ---------- */
  prac: () =>
    page(
      wide() ? { bank: 'Question bank', mock: 'Mock exam', err: 'Câu sai' }[st.pt] : 'Luyện',
      prac(),
      'pw1',
      !wide() && st.pt === 'bank' ? `<div class="dock">${bgo()}</div>` : '',
    ),
  q: () => (S.exam || S.rep ? exam() : quizV()),
  rep: repV,
  done: () =>
    `<div class="dn"><p>${esc(S.title)}</p><h1 class="n">${score() * 3}<small>/${S.list.length * 3} điểm</small></h1><div class="lad">${S.r.map((r, i) => `<i class="${r.ok ? 'ok' : 'no'}" style="--n:${i}"></i>`).join('')}</div><table><tbody>${S.r.map((r, i) => `<tr><td class="n">${i + 1}</td><td>${r.ok ? 'Đúng' : 'Sai'}</td><td>${r.sure ? 'chắc' : 'đoán'}</td><td>${after3(r)}</td></tr>`).join('')}</tbody></table><button class="pr" data-a="go:home">Về tổng quan</button></div>`,

  /* ---------- tôi / tiến độ ---------- */
  me: () => {
    const row = (i, t, v, a = '') =>
      `<${a ? `button data-a="${a}"` : 'div'} class="sr">${ic(i)}<span>${t}</span><em>${v}</em>${a ? ic('go') : ''}</${a ? 'button' : 'div'}>`;
    return page(
      'Hồ sơ',
      `<section class="cd hero"><span class="av xl1">${UN[0]}</span><div><h2>${UN}</h2><p class="mu">CFA Level III, thi ${dm(P.exam)}/${P.exam.slice(0, 4)}</p></div><div class="tri"><div><b class="n">${STREAK}</b><small>ngày liên tiếp</small></div><div><b class="n">${RS.hours}</b><small>giờ đã học</small></div><div><b class="n">${RS.done}</b><small>câu đã làm</small></div></div></section>
  <section class="cd calc"><header><h3>Lịch học</h3><p class="mu">${RS.best ? `Dài nhất ${RS.best} ngày liên tiếp` : 'Chưa có ngày học nào'}</p></header>${cal()}<div class="kg"><span>Nghỉ</span>${[0, 3, 4, 5].map((c) => `<i class="h${c}"></i>`).join('')}<span>Học nhiều</span></div></section>
  <div class="mg"><section class="cd"><h3>Điểm đang có theo môn</h3>${SUB.map((s, i) => `<button class="sb1" data-a="learn:${i}"><span>${s.n}</span><i><u style="transform:scaleX(${pct(s) / 100})"></u></i><b class="n">${have(s)}/${s.p}</b></button>`).join('')}</section>
  <section class="cd"><h3>Vì sao bạn sai</h3>${WRONG.length ? '' : '<p class="mu">Khi làm sai một câu, bạn chọn lý do và phần này sẽ đếm lại.</p>'}${why
    .map((w) => {
      const n = WRONG.filter((x) => x.w === w).length;
      return `<div class="sb1 no1"><span>${w}</span><i><u style="transform:scaleX(${n / (WRONG.length || 1)})"></u></i><b class="n">${n} câu</b></div>`;
    })
    .join('')}<button class="gh" data-a="prac:err">Xem câu sai</button></section></div>
  <h3 class="gt">Mục tiêu</h3><section class="cd set">${row('flag', 'Kỳ thi', `${dm(P.exam)}/${P.exam.slice(0, 4)}`, 'go:cal')}${row('clock', 'Học mỗi ngày', `${P.min[0]} phút`, 'go:cal')}</section>
  <h3 class="gt">Hiển thị</h3><section class="cd set"><div class="sr">${ic('moon')}<span>Giao diện</span><div class="mn">${[
    ['light', 'Sáng'],
    ['dark', 'Tối'],
    ['auto', 'Tự động'],
  ]
    .map(([k, t]) => `<button data-a="theme:${k}" class="${st.th === k ? 'on' : ''}">${t}</button>`)
    .join('')}</div></div></section>
  ${accountRows(row)}`,
      'mep',
    );
  },
  login: () => {
    const w = innerWidth,
      h = innerHeight;
    return `<div class="lg"><div class="bgm">${squar(
      LM.map((l) => ({ ...l })),
      0,
      0,
      w,
      h,
    )
      .map(
        (l) =>
          `<i class="${heat({ ok: (l.n * 37 + l.s * 23) % 95 })}" style="left:${l.x}px;top:${l.y}px;width:${l.w - 2}px;height:${l.h - 2}px;--d:${(l.x + l.y) / (w + h)}"></i>`,
      )
      .join(
        '',
      )}</div><div class="lb"><h1>Xin chào, mừng bạn đến với L3 Study</h1><p>Bài đọc, câu hỏi, mock và lịch học CFA Level III ở cùng một chỗ. Đăng nhập một lần, tiến độ theo bạn sang mọi máy.</p><button class="gg" data-a="gin">${G}Tiếp tục với Google</button></div></div>`;
  },
};

/* ---------- câu hỏi cuối bài giảng ---------- */
Object.assign(st, { ls: 0, fs: 0, iq: {}, off: {}, th: CFG.t || 'dark', fsz: 1 });
/* mỗi câu một mục khác nhau, ưu tiên câu có lời giải dài */
const lessonQ = (id) => {
  const g = {};
  (BYLM[id] || [])
    .filter((q) => q.o && !q.v)
    .sort((a, b) => plain(b.e).length - plain(a.e).length)
    .forEach((q) => {
      const k = q.l[0][1];
      (g[k] = g[k] || []).push(q);
    });
  const L = Object.values(g),
    o = [];
  for (let i = 0; L.some((x) => x[i]); i++) L.forEach((x) => x[i] && o.push(x[i]));
  const k = ((st.off[id] || 0) * 5) % Math.max(5, o.length - (o.length % 5));
  return o.slice(k, k + 5);
};
const iqCard = (q, i) => {
  const c = st.iq[q.id];
  return `<article class="qc ${c ? (c === q.a ? 'R' : 'W') : ''}" id="iq-${q.id}"><header><b class="n">Câu ${i + 1}</b><button data-a="jump:${q.l[0][1]}">${vname(q.l[0][2])}</button></header><div class="qx qq">${q.q}</div><div class="os qx">${q.o
    .map((o, k) => {
      const L = 'ABC'[k],
        s = c ? (L === q.a ? 'ok' : L === c ? 'no' : 'dim') : '';
      return `<div class="op ${s}"><button class="pk" data-a="ians:${q.id}:${L}:${i}" ${c ? 'disabled' : ''}><b class="k">${s === 'ok' ? ic('ok', 'dr') : s === 'no' ? ic('x', 'dr') : L}</b><span class="tx">${o}</span></button></div>`;
    })
    .join(
      '',
    )}${c ? '<span class="beam"></span>' : ''}</div>${c ? `<div class="log"><div class="lh"><h2>${c === q.a ? 'Đúng rồi' : 'Đáp án là ' + q.a}</h2></div><div class="qx ex">${steps(q)}</div></div>` : ''}</article>`;
};

/* ---------- làm câu hỏi trong question bank ---------- */
const flow = (q, r) =>
  `<div class="qx qq" data-h="q:${q.id}">${q.q}</div><div class="os qx">${opts(q, r)}${r ? '<span class="beam"></span>' : ''}</div>${r ? `<div class="log"><div class="lh"><h2>${verdict(q, r)}</h2><b class="n ${r.ok ? 'up' : 'neg'}">${r.es ? '' : r.ok ? '+3' : '0'}</b></div><div class="qx ex">${steps(q)}</div><p class="af">${after3(r)}</p>${r.es ? markBox(q) : causes(r)}${noteLink(q)}</div>` : ''}`;
const cls = (r) => (r ? (r.ok || r.es ? 'R' : 'W') : '');
const quizV = () => {
  const q = cur(),
    r = S.r[S.i];
  return `<div class="qw ${q.v ? 'vv' : ''} ${cls(r)}"><header class="qh"><button class="ib" data-a="back" aria-label="Lưu và thoát">${ic('x')}</button><b class="ti">${esc(S.title)}</b><div class="sg">${segs()}</div><b class="n pl3">${score() * 3}<small> điểm</small></b></header><div class="bd">${vig(q)}${q.v ? grip : ''}<section class="qp scr"><p class="no n">Câu ${S.i + 1}/${S.list.length}</p>${flow(q, r)}</section></div><footer class="sf">${r ? '<button class="pr full" data-a="next">Câu tiếp theo</button>' : `<button class="sb gh" data-a="guess" ${st.sel ? '' : 'disabled'}>Tôi đang đoán</button><button class="sb pr" data-a="sure" ${st.sel ? '' : 'disabled'}>Tôi chắc chắn</button>`}</footer></div>`;
};

/* ---------- phòng thi: cây câu hỏi, case bên trái đứng yên, câu hỏi bên phải ---------- */
const grip = '<div class="grip" role="separator" aria-label="Kéo để đổi cỡ phần đề bài"></div>';
const where = (i) => {
  let k = 0;
  const G1 = S.g || (S.g = groups(S.list));
  for (let n = 0; n < G1.length; n++) {
    if (i < k + G1[n].length) return [n, i - k, k, G1[n]];
    k += G1[n].length;
  }
};
const done1 = (i) => !!(S.ans || {})[S.list[i].id];
const mk1 = (i) => {
  const r = S.r[i];
  return `${S.rep ? (r.es ? 'es' : r.ok ? 'ok' : 'no') : done1(i) ? 'an' : ''} ${S.fl && S.fl[i] ? 'fg1' : ''} ${i === S.i ? 'me1' : ''}`;
};
const lab = (i) => {
  const [n, j] = where(i);
  return `${n + 1}.${j + 1}`;
};
const sayq = (i) =>
  `Câu ${lab(i)}${S.rep ? '' : done1(i) ? ', đã trả lời' : ', chưa trả lời'}${S.fl && S.fl[i] ? ', có đánh dấu' : ''}`;
const xtree = () => {
  const [n] = where(S.i);
  let k = 0;
  return S.g
    .map((g, a) => {
      const s = k;
      k += g.length;
      const c = S.rep ? 0 : g.filter((_, j) => done1(s + j)).length;
      return `<button class="xs ${a === n ? 'on' : ''} ${c === g.length ? 'full1' : ''}" data-a="jq:${s}" aria-expanded="${a === n}"><span>${a + 1}</span><small class="n">${S.rep ? '' : `${c}/${g.length}`}</small>${ic('down')}</button>${a === n ? g.map((_, j) => `<button class="xq ${mk1(s + j)}" data-a="jq:${s + j}" aria-label="${sayq(s + j)}">${a + 1}.${j + 1}${S.fl && S.fl[s + j] ? ic('flag') : ''}</button>`).join('') : ''}`;
    })
    .join('');
};
const exam = () => {
  const q = cur(),
    r = S.r[S.i],
    [n, j, k, g] = where(S.i),
    last = S.i === S.list.length - 1;
  S.fl = S.fl || {};
  return `<div class="qw xw ${q.v ? 'vv' : ''} ${cls(r)}"><header class="xh"><b class="xt1">${esc(S.title)}<small class="n">Câu ${lab(S.i)} <span>(ID ${q.id})</span></small></b><span class="clkw">${S.exam ? `${ic('clock')}<span><small>Thời gian còn lại</small><b class="clk n">${clock(S.left)}</b></span>` : ''}</span><div>${S.exam ? `<button class="xb" data-a="back">Tạm dừng</button><button class="xb st1" data-a="ask">Nộp bài</button>` : '<button class="xb st1" data-a="rep">Về bảng điểm</button>'}</div></header>
  <div class="xm"><nav class="xt scr2" aria-label="Các câu trong đề">${xtree()}</nav><div class="bd">${vig(q)}${q.v ? grip : ''}<section class="qp scr"><div class="xj"><h2>Câu ${j + 1} trên ${g.length}</h2><div class="xc">${g.map((_, m) => `<button class="${mk1(k + m)}" data-a="jq:${k + m}" aria-label="${sayq(k + m)}">${n + 1}.${m + 1}</button>`).join('')}</div>${q.p && !q.o ? `<span class="n">${q.p} điểm</span>` : ''}</div>${flow(q, r)}</section></div></div>
  <footer class="xf"><div class="xl"><button data-a="grid">${ic('grid')}<span>Bảng câu hỏi</span></button><button data-a="fsz">${ic('size')}<span>Cỡ chữ</span></button></div><div class="xr">${S.exam ? `<button class="xb fl2 ${S.fl[S.i] ? 'on' : ''}" data-a="flag" aria-pressed="${!!S.fl[S.i]}">${ic('flag')}<span>Đánh dấu</span></button>` : ''}<button class="xb" data-a="jq:${S.i - 1}" ${S.i ? '' : 'disabled'}>${ic('back')}<span>Câu trước</span></button><button class="xb pr1" data-a="${last ? (S.exam ? 'ask' : 'rep') : `jq:${S.i + 1}`}"><span>${last ? (S.exam ? 'Nộp bài' : 'Xong') : 'Câu tiếp'}</span>${ic('go')}</button></div></footer></div>`;
};
const sheet = (h) => {
  const d = $('#dlg');
  d.innerHTML = `<div class="ds" role="dialog" aria-modal="true">${h}</div>`;
  d.className = 'on';
  const b = $('.gh', d);
  if (b && !$('#frm', d)) b.focus();
  else {
    d.firstElementChild.tabIndex = -1;
    d.firstElementChild.focus();
  }
};

/* ---------- câu sai ---------- */
const errV = () => {
  if (!WRONG.length)
    return '<div class="emp"><h2>Chưa có câu sai nào</h2><p class="mu">Câu bạn làm sai sẽ vào đây kèm ngày ôn lại. Bắt đầu bằng 20 câu của bài vừa đọc.</p><button class="pr" data-a="prac:bank">Mở question bank</button></div>';
  const s = st.es ?? -1,
    L = WRONG.filter((x) => s < 0 || x.l.s === s),
    due = L.filter((x) => !x.due);
  return `<div class="er"><div class="cs hsc su">${chip('esub', -1, `Tất cả ${WRONG.length}`, s < 0)}${SUB.map(
    (x, i) => {
      const n = WRONG.filter((y) => y.l.s === i).length;
      return n ? chip('esub', i, `${x.n} ${n}`, s === i) : '';
    },
  ).join(
    '',
  )}</div><button class="main" data-a="redo" ${due.length ? '' : 'disabled'}>${due.length ? `Ôn ${due.length} câu đến hạn hôm nay` : 'Không có câu nào đến hạn'}</button>${L.map((x) => `<button class="lr1" data-a="err1:${x.q.id}"><b class="wd1 ${x.due ? '' : 'due'}">${x.due ? (x.due === 1 ? 'Mai' : '3 ngày') : 'Nay'}</b><span><b class="cl2">${esc(plain(x.q.q).slice(0, 220))}</b><small>${SUB[x.l.s].n} LM${x.l.n}, ${x.w.toLowerCase()}</small></span>${ic('go')}</button>`).join('')}</div>`;
};

/* ---------- điều khiển thêm ---------- */
const dark = () => (st.th === 'auto' ? matchMedia('(prefers-color-scheme:dark)').matches : st.th === 'dark');
const paint = () => {
  document.documentElement.dataset.t = dark() ? 'dark' : 'light';
};
Object.assign(A, {
  theme: (k) => {
    st.th = typeof k === 'string' ? k : dark() ? 'light' : 'dark';
    paint();
    parent.setT && parent.setT(st.th);
    if (st.view !== 'login') draw(0);
  },
  learn: (i) => {
    if (i !== '' && i !== undefined) st.ls = +i;
    A.go('learn');
  },
  fsub: (i) => {
    st.fs = +i;
    draw(0);
    $('.scr').scrollTop = 0;
  },
  prac: (k) => {
    if (k) st.pt = k;
    A.go('prac');
  },
  back: () => {
    if (S && st.view === 'q') {
      if (S.exam) {
        st.saved = S;
        S = null;
        st.pt = 'mock';
        return A.go('prac');
      }
      if (S.rep) return A.rep();
      if (st.from) {
        const f = st.from;
        st.from = null;
        return A.go(f);
      }
    }
    if (st.view === 'rep') {
      st.pt = 'mock';
      return A.go('prac');
    }
    if (S && st.back === 'q') {
      st.view = 'q';
      st.back = null;
      return draw(1);
    }
    A.go(st.view === 'note' ? 'learn' : 'home');
  },
  lm: (id) => {
    st.lm = id;
    st.ls = ML[id].s;
    st.view = 'note';
    st.at = null;
    S = null;
    draw(1);
  },
  toq: () => $('#iq').scrollIntoView({ block: 'start' }),
  moreq: () => {
    st.off[st.lm] = (st.off[st.lm] || 0) + 1;
    draw(0);
    A.toq();
  },
  ians: (id, L, i) => {
    st.iq[id] = L;
    const o = $('#iq-' + id),
      t = document.createElement('div');
    t.innerHTML = iqCard(QQ[id], +i);
    const n = t.firstElementChild;
    n.classList.add('rev');
    o.replaceWith(n);
    $$('.qx', n).forEach(dress);
  },
  bk1: (id) => {
    st.from = 'note';
    const l = BYLM[id];
    start([...l.filter((q) => q.v), ...l.filter((q) => !q.v)], ML[id].t);
  },
  quiz: (id) => {
    st.from = st.view;
    start(pickLM(id, 6), ML[id].t);
  },
  set: (id) => {
    st.from = 'home';
    start(setOf(id), 'Item set, ' + ML[id].t);
  },
  day: () => {
    st.from = 'home';
    start(
      WRONG.filter((x) => !x.due)
        .slice(0, 8)
        .map((x) => x.q),
      'Ôn câu sai',
    );
  },
  redo: () => {
    const s = st.es ?? -1;
    st.from = 'prac';
    start(
      WRONG.filter((x) => !x.due && (s < 0 || x.l.s === s)).map((x) => x.q),
      'Ôn câu sai',
    );
  },
  err1: (id) => {
    st.from = 'prac';
    start([QQ[id]], 'Ôn câu sai');
  },
  esub: (i) => {
    st.es = +i;
    draw(0);
  },
  jq: (i) => {
    shutD();
    S.i = +i;
    if (st.view !== 'q') st.view = 'q';
    draw(1);
  },
  flag: () => {
    S.fl[S.i] = !S.fl[S.i];
    draw(0);
  },
  fsz: () => {
    st.fsz = st.fsz >= 1.25 ? 1 : st.fsz + 0.125;
    draw(0);
  },
  grid: () =>
    sheet(
      `<h2>Bảng câu hỏi</h2><p class="mu">${S.rep ? 'Xanh là đúng, đỏ là sai, viền đứt là essay.' : `Đã trả lời ${S.list.filter((_, i) => done1(i)).length} trên ${S.list.length} câu. Ô tô đầy là đã trả lời.`}</p><div class="gd">${S.g
        .map((g, a) => {
          const s = S.g.slice(0, a).reduce((n, x) => n + x.length, 0);
          return `<div><b class="n">${a + 1}</b>${g.map((_, j) => `<button class="${mk1(s + j)}" data-a="jq:${s + j}" aria-label="${sayq(s + j)}">${j + 1}${S.fl && S.fl[s + j] ? ic('flag') : ''}</button>`).join('')}</div>`;
        })
        .join('')}</div><button class="gh" data-a="shutd">Đóng</button>`,
    ),
  ask: () => {
    const m = S.list.filter((_, i) => !done1(i)).length,
      f = Object.values(S.fl).filter(Boolean).length;
    sheet(
      `<h2>Nộp bài?</h2><p>${m ? `Còn ${m} câu chưa trả lời` : 'Bạn đã trả lời hết'}${f ? `, ${f} câu đang đánh dấu` : ''}. Nộp xong mới thấy đáp án.</p><div class="rw"><button class="gh" data-a="shutd">Làm tiếp</button><button class="pr" data-a="hand">Nộp bài</button></div>`,
    );
  },
  shutd: () => shutD(),
  enext: () => (S.i < S.list.length - 1 ? A.jq(S.i + 1) : A.ask()),
});
const shutD = () => {
  const d = $('#dlg');
  d.className = '';
  d.replaceChildren();
};
{
  const h = A.hand;
  A.hand = () => {
    shutD();
    h();
  };
  const pk = A.pick;
  A.pick = (L) => {
    pk(L);
    if (S.exam) {
      $$(`[data-a="jq:${S.i}"]`).forEach((b) => b.matches('.xq,.xc button') && b.classList.add('an'));
      const s = $('.xs.on');
      if (s) {
        const [, , k, g] = where(S.i),
          c = g.filter((_, j) => done1(k + j)).length;
        $('small', s).textContent = `${c}/${g.length}`;
      }
    }
  };
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') shutD();
});
document.addEventListener('mouseover', (e) => {
  const t = e.target.closest('.tg button');
  if (t && wide() && st.tile !== t.dataset.t) {
    st.tile = t.dataset.t;
    $('.inf').innerHTML = info();
  }
});
/* kéo ranh giới giữa đề và câu hỏi */
document.addEventListener('pointerdown', (e) => {
  const g = e.target.closest('.grip');
  if (!g) return;
  e.preventDefault();
  g.setPointerCapture(e.pointerId);
  const b = g.parentElement.getBoundingClientRect(),
    v = $('.vg');
  const mv = (x) => {
    st.sp = Math.min(
      0.72,
      Math.max(0.18, wide() ? (x.clientX - b.left) / b.width : (x.clientY - b.top) / b.height),
    );
    v.style.flex = `0 0 ${st.sp * 100}%`;
  };
  g.onpointermove = mv;
  g.onpointerup = () => (g.onpointermove = null);
});
/* công thức lấy thẳng từ note */
const forms = () => {
  const box = $('.fms');
  if (!box) return;
  box.innerHTML = SUB[st.fs].lm
    .map((n) => {
      const d = document.createElement('div');
      d.innerHTML = noteHTML(n.id).replace(/<img[^>]*>/g, '');
      let h = null;
      const seen = new Set();
      const rows = $$('h3,h4,math[display=block]', d)
        .map((e) => {
          if (e.tagName !== 'math' && e.tagName !== 'MATH') {
            h = e;
            return '';
          }
          const t = e.textContent;
          if (!h || seen.has(t)) return '';
          seen.add(t);
          const nw = h !== box.h;
          box.h = h;
          return `${nw ? `<button class="fh1" data-a="note:${n.id}:${h.id}">${vname(h.textContent)}</button>` : ''}<div class="fo">${e.outerHTML}</div>`;
        })
        .join('');
      return `<section class="cd"><h3>LM${n.lm}. ${esc(n.title)}</h3>${rows || '<p class="mu">Bài này không có công thức riêng.</p>'}</section>`;
    })
    .join('');
  dress(box);
};
/* giữ nguyên phần đề (chỗ đang đọc, chữ đã tô) khi chuyển câu trong cùng một case */
{
  const d0 = draw;
  draw = (en, c) => {
    const o = $('.vg'),
      sc = o ? o.scrollTop : 0,
      rs = $('.rs1') ? $('.rs1').scrollTop : 0,
      xs = $('.xt') ? $('.xt').scrollTop : 0;
    if (o) S1.set(o.dataset.v, o);
    d0(en, c);
    paint();
    const n = $('.vg');
    if (n) {
      const k = S1.get(n.dataset.v),
        same = o && n.dataset.v === o.dataset.v;
      if (k) {
        n.replaceWith(k);
        k.scrollTop = same ? sc : 0;
        if (same) k.classList.add('still');
        else k.classList.remove('still');
      }
      if (st.sp) $('.vg').style.flex = `0 0 ${st.sp * 100}%`;
    }
    if ($('.bd')) $('.bd').style.fontSize = st.fsz + 'em';
    if ($('.rs1')) $('.rs1').scrollTop = rs;
    if ($('.xt')) {
      $('.xt').scrollTop = xs;
      const m = $('.xq.me1');
      m && m.scrollIntoView({ block: 'nearest' });
    }
    forms();
    spy();
    paintHL();
    const et = $('.et');
    if (et) {
      grow(et);
      if (en && wide()) et.focus({ preventScroll: true });
    }
  };
}
const S1 = new Map();
A.jump = (id) => {
  const e = document.getElementById(id);
  e && e.scrollIntoView({ block: 'start' });
};
