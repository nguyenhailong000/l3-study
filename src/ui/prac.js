/* ---------- Luyện: Question bank và Mock test ---------- */
Object.assign(st, { pt: 'bank', bs: 0, bl: null, bf: 'all', bn: 20, mk: 0 });
const MK = D.SETS.filter((s) => s.mock);
/* trạng thái ví dụ của từng câu: suy ra từ tiến độ ví dụ của LM */
const state = (id) => (BYLM[id] || []).map((x) => [x, stateOf(x)]);
const pool = () =>
  [...(st.bl || [])]
    .flatMap(state)
    .filter(([, s]) => st.bf === 'all' || s === st.bf)
    .map(([q]) => q);
/* giữ trọn một vignette, không cắt giữa chừng */
const take = () => {
  const p = pool(),
    o = [];
  for (const q of p) {
    if (st.bn && o.length >= st.bn && !(q.v && o.at(-1).v === q.v)) break;
    o.push(q);
  }
  return o;
};
const seg2 = () =>
  `<div class="pt2" role="tablist">${[
    ['bank', 'Question bank'],
    ['mock', 'Mock exam'],
    ['err', 'Câu sai'],
  ]
    .map(
      ([k, t]) =>
        `<button role="tab" aria-selected="${st.pt === k}" data-a="ptab:${k}" class="${st.pt === k ? 'on' : ''}">${t}</button>`,
    )
    .join('')}</div>`;
const chip = (a, v, t, on) =>
  `<button data-a="${a}:${v}" class="cp ${on ? 'on' : ''}" aria-pressed="${on}">${t}</button>`;
const bgo = () => {
  const n = take().length;
  return `<button class="main" data-a="bgo" ${n ? '' : 'disabled'}>${n ? `Luyện ${n} câu` : 'Không có câu nào khớp'}</button>`;
};
const bank = () => {
  if (!st.bl) st.bl = new Set([SUB[st.bs].lm[0].id]);
  const s = SUB[st.bs],
    ids = s.lm.map((n) => n.id),
    all = ids.every((i) => st.bl.has(i)),
    other = [...st.bl].filter((i) => !ids.includes(i)).length;
  return `<div class="bk2" style="--c:${s.c}"><section class="s1"><h2>Môn</h2><div class="su">${SUB.map(
    (x, i) => {
      const k = x.lm.filter((m) => st.bl.has(m.id)).length;
      return `<button data-a="bsub:${i}" class="${i === st.bs ? 'on' : ''}" style="--c:${x.c}"><b>${x.n}</b><small>${x.lm.reduce((t, m) => t + (BYLM[m.id] || []).length, 0)} câu${k ? `, chọn ${k} LM` : ''}</small></button>`;
    },
  ).join('')}</div></section>
  <section class="s2"><div class="h"><h2>${s.n}</h2><button class="al" data-a="ball">${all ? 'Bỏ chọn' : 'Chọn cả môn'}</button></div><div class="ll">${ids
    .map((id) => {
      const l = ML[id],
        on = st.bl.has(id);
      return `<button role="checkbox" aria-checked="${on}" data-a="blm:${id}" class="${on ? 'on' : ''}"><i class="ck">${on ? ic('ok') : ''}</i><span>LM${l.n}. ${esc(l.t)}<small>${l.q} câu${l.ok ? `, nắm ${l.ok}%` : ', chưa làm'}</small></span></button>`;
    })
    .join('')}</div></section>
  <section class="s3"><div><h2>Loại câu</h2><div class="cs">${[
    ['all', 'Tất cả'],
    ['new', 'Chưa làm'],
    ['no', 'Đang sai'],
  ]
    .map(([k, t]) => chip('bflt', k, t, st.bf === k))
    .join(
      '',
    )}</div></div><div><h2>Số câu</h2><div class="cs">${[10, 20, 40, 0].map((k) => chip('bnum', k, k || 'Hết', st.bn === k)).join('')}</div></div>${wide() ? bgo() : ''}<p class="nb2">${st.bl.size ? `${pool().length} câu khớp trong ${st.bl.size} LM${other ? `, gồm ${other} LM ở môn khác` : ''}` : 'Chọn ít nhất một LM'}</p></section></div>`;
};
const groups = (l) => {
  const g = new Map();
  l.forEach((q) => {
    const k = q.v || q.id;
    g.has(k) ? g.get(k).push(q) : g.set(k, [q]);
  });
  return [...g.values()];
};
const mock = () => {
  const g = groups(MK[st.mk].items),
    es = g.filter((x) => x.some((q) => !q.o)).length,
    c = SUB[[0, 1, 2, 5][st.mk]].c;
  return `<div class="mk2">${st.saved ? `<button class="rs" data-a="resume"><span><b>Làm tiếp ${esc(st.saved.title)}</b><small>Đang ở câu ${st.saved.i + 1} trên ${st.saved.list.length}, còn ${clock(st.saved.left)}</small></span>${ic('go')}</button>` : ''}<div class="ms">${MK.map((m, i) => `<button data-a="mpick:${i}" class="${st.mk === i ? 'on' : ''}" style="--c:${SUB[[0, 1, 2, 5][i]].c}"><b>Mock ${i + 1}</b><small>${mockState(i)}</small></button>`).join('')}</div>
  <section class="md" style="--c:${c}"><h2>Mock ${st.mk + 1}</h2><p>${g.length} set: ${g.length - es} item set và ${es} set có essay. Chấm sau khi nộp, giống phòng thi.</p>${mockBack()}<div class="mo"><button data-a="mgo:0"><b>Cả đề</b><small>${g.length} set, 4 giờ 24 phút</small></button><button data-a="mgo:1"><b>Session 1</b><small>11 set, 2 giờ 12 phút</small></button><button data-a="mgo:2"><b>Session 2</b><small>${g.length - 11} set, 2 giờ 12 phút</small></button><button data-a="mgo:3"><b>Chỉ essay</b><small>${es} set, ${es * 12} phút</small></button></div></section></div>`;
};
const prac = () =>
  `<div class="pw">${seg2()}${st.pt === 'bank' ? bank() : st.pt === 'mock' ? mock() : errV()}</div>`;
const clock = (s) =>
  `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
let tick;
const run = () => {
  clearInterval(tick);
  tick = setInterval(() => {
    if (!S || !S.exam || st.view !== 'q') return clearInterval(tick);
    S.left = Math.max(0, S.left - 1);
    const c = $('.clk');
    if (c) c.textContent = clock(S.left);
    if (!S.left) A.hand();
  }, 1000);
};
Object.assign(A, {
  prac: (k) => {
    st.pt = k;
    A.go('prac');
  },
  ptab: (k) => {
    st.pt = k;
    draw(1);
  },
  bsub: (i) => {
    const old = SUB[st.bs].lm.map((n) => n.id);
    st.bs = +i;
    if (st.bl.size === 1 && old.includes([...st.bl][0])) st.bl = new Set([SUB[i].lm[0].id]);
    draw(0);
  },
  blm: (id) => {
    st.bl.has(id) ? st.bl.delete(id) : st.bl.add(id);
    draw(0);
  },
  ball: () => {
    const ids = SUB[st.bs].lm.map((n) => n.id),
      all = ids.every((i) => st.bl.has(i));
    ids.forEach((i) => (all ? st.bl.delete(i) : st.bl.add(i)));
    draw(0);
  },
  bflt: (k) => {
    st.bf = k;
    draw(0);
  },
  bnum: (k) => {
    st.bn = +k;
    draw(0);
  },
  bgo: () => {
    st.from = 'prac';
    const l = [...st.bl];
    start(take(), l.length === 1 ? ML[l[0]].t : `${l.length} LM`);
  },
  mpick: (i) => {
    st.mk = +i;
    draw(0);
  },
  resume: () => {
    S = st.saved;
    st.saved = null;
    st.view = 'q';
    draw(1);
    run();
  },
  prev: () => {
    if (S.i) {
      S.i--;
      draw(1);
    }
  },
  enext: () => {
    if (S.i < S.list.length - 1) {
      S.i++;
      draw(1);
    } else A.hand();
  },
  hand: () => {
    clearInterval(tick);
    S.r = S.list.map((q) => {
      const c = S.ans[q.id];
      return q.o ? { c, ok: c === q.a, sure: true, blank: !c } : { es: 1, c, sure: true };
    });
    S.exam = 0;
    S.rep = 1;
    st.view = 'rep';
    draw(1);
  },
  rq: (i) => {
    S.i = +i;
    st.view = 'q';
    draw(1);
  },
  rep: () => {
    st.view = 'rep';
    draw(1);
  },
  tick: (_, el) => el.classList.toggle('on'),
});
{
  const pick = A.pick;
  A.pick = (L) => {
    pick(L);
    if (S.exam && cur().o) S.ans[cur().id] = L;
  };
}
document.addEventListener('input', (e) => {
  if (e.target.matches('.et') && S && S.exam) S.ans[cur().id] = e.target.value;
});
/* tự chấm essay: tách các ý có ghi điểm trong guideline answer */
const marks = (q) => {
  const t = plain(q.e).replace(/([a-z\)])\.(\d)/g, '$1. $2');
  return [...t.matchAll(/(\d+(?:\.5)?)\s*points?\s+(?:each\s+)?for\s+([^.]{6,150})/gi)].map((m) => [
    m[1],
    m[2].trim(),
  ]);
};
const essayBody = (q, r) =>
  r
    ? `<div class="ea"><small>Bài của bạn</small><p>${r.c ? esc(r.c) : 'Bỏ trống'}</p></div>`
    : `<div class="ew"><textarea class="et" spellcheck="false" placeholder="Gõ câu trả lời ở đây" aria-label="Câu trả lời">${esc((S.ans || {})[q.id] || '')}</textarea><footer><span>Kết luận trước, rồi lý do. Tự lưu khi gõ.</span><span><b class="n">0</b> từ</span></footer></div>`;
const markBox = (q) => {
  const m = marks(q);
  return `<div class="tk2">${essayBody(q, S.r[S.i])}<b>Tự chấm: bài của bạn có ý nào?</b>${m.length ? m.map(([p, t]) => `<button data-a="tick"><i>${p}</i><span>${esc(t)}</span></button>`).join('') : `<div class="cz"><div>${Array.from({ length: q.p + 1 }, (_, i) => `<button data-a="tick">${i} điểm</button>`).join('')}</div></div>`}</div>`;
};
const cmpH = (q, r) =>
  r.es
    ? ''
    : `<div class="cmp qx">${r.ok || r.blank ? '' : `<div class="cn"><b>${r.c}</b><div>${q.o['ABC'.indexOf(r.c)]}</div></div>`}<div class="cy"><b>${q.a}</b><div>${q.o['ABC'.indexOf(q.a)]}</div></div></div>`;
const repV = () => {
  const g = groups(S.list),
    mc = S.r.filter((r) => !r.es),
    got = mc.filter((r) => r.ok).length * 3,
    es = S.r.length - mc.length;
  let k = 0;
  return `<div class="rp"><header class="qh"><button class="ib" data-a="back" aria-label="Về Mock exam">${ic('x')}</button><b>${esc(S.title)}</b></header><div class="scr rs2"><h1 class="n">${mc.length ? `${got} trên ${mc.length * 3} điểm` : 'Đã nộp essay'}</h1><p>${mc.length ? 'Phần item set. ' : ''}${es ? `Còn ${es} câu essay để bạn tự chấm theo từng ý.` : ''}</p>${g
    .map((x, i) => {
      const s = k;
      k += x.length;
      const e = x.some((q) => !q.o),
        mx = e && x.some((q) => q.o);
      return `<section><div><b>Set ${i + 1}</b><small>${mx ? 'Có cả hai' : e ? 'Essay' : `${x.filter((_, j) => S.r[s + j].ok).length * 3}/${x.length * 3} điểm`}</small></div><div class="qs">${x
        .map((q, j) => {
          const r = S.r[s + j];
          return `<button class="${r.es ? 'es' : r.ok ? 'ok' : 'no'}" data-a="rq:${s + j}" aria-label="Câu ${s + j + 1}, ${r.es ? 'essay' : r.ok ? 'đúng' : 'sai'}">${s + j + 1}</button>`;
        })
        .join('')}</div></section>`;
    })
    .join('')}</div></div>`;
};
