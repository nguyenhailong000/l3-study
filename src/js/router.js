// Thanh 5 tab và hàm go() để chuyển trang.
import { $, $$, main, small } from './dom.js';
import { closeD } from './drawer.js';
import { ic } from './icons.js';
import { home } from './pages/home.js';
import { mocks } from './pages/mocks.js';
import { notesPage } from './pages/notes.js';
import { dataPage } from './pages/profile.js';
import { progress } from './pages/progress.js';
import { resultPage } from './pages/result.js';
import { review } from './pages/review.js';
import { search } from './pages/search.js';
import { testPage } from './pages/test.js';
import { bank, topics } from './pages/topics.js';
import { PHONE, S, app, notesReady, save } from './state.js';
import { look } from './theme.js';

const TABS = [
  ['home', 'Home'],
  ['test', 'Test'],
  ['topics', 'Topics'],
  ['progress', 'Progress'],
  ['profile', 'Profile'],
];
const TABOF = {
  home: 0,
  review: 0,
  result: 1,
  test: 1,
  mocks: 1,
  topics: 2,
  topic: 2,
  bank: 2,
  notes: 2,
  note: 2,
  search: 2,
  progress: 3,
  profile: 4,
  data: 4,
};
export function head() {
  const t = app.cur.split(':')[0],
    k = TABOF[t] || 0,
    H = $('#hd');
  if (!H.firstChild)
    H.innerHTML =
      '<span class="brand">' +
      (PHONE ? 'L3 Study' : 'CFA® Level III · Study') +
      '</span><nav id="nav"><i id="lens"></i>' +
      TABS.map(([k, v]) => `<a data-go="${k}" role="button" tabindex="0">${ic(k)}<span>${v}</span></a>`).join(
        '',
      ) +
      '</nav><span class="tools"><a data-go="search" title="Tìm câu hỏi">' +
      ic('search') +
      '</a><a data-go="smaller" title="Chữ nhỏ hơn">A−</a><a data-go="bigger" title="Chữ lớn hơn">A+</a><a data-go="dark" title="Sáng / tối">' +
      ic('moon') +
      '</a></span>';
  $$('#nav a', H).forEach((a, i) => {
    a.classList.toggle('on', i === k);
    i === k ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  });
  $('#lens').style.setProperty('--k', k);
}

export function go(v) {
  if (v === 'dark') {
    S.dark = !S.dark;
    save();
    look();
    return;
  }
  if (v === 'smaller' || v === 'bigger') {
    const d = v === 'bigger' ? 1 : -1;
    if (small()) S.fsm = Math.min(20, Math.max(12, (S.fsm || 15) + d));
    else S.fs = Math.min(23, Math.max(14, S.fs + d));
    save();
    look();
    return;
  }
  if (v === 'data') v = 'profile';
  if (v === 'notes' && !S.lastNote) v = 'note:AA1';
  document.body.classList.remove('exm');
  clearInterval(app.timer);
  app.cur = v;
  app.sess = null;
  closeD();
  const [k, a] = v.split(':');
  if (k.startsWith('note') && !app.notes) {
    notesReady.then(() => app.cur === v && !app.sess && go(v));
    return head();
  }
  main.scrollTop = 0;
  ({
    home,
    test: testPage,
    topics,
    progress,
    result: resultPage,
    topic: () => bank(+a || 0),
    bank: () => bank(+a || 0),
    mocks,
    notes: () => notesPage(a),
    note: () => notesPage(a),
    review: () => review(a),
    search,
    profile: dataPage,
  })[k]();
  head();
}

// Bàn phím: Enter hoặc Space trên một nút tự vẽ thì như bấm vào nó (màn hình làm bài có phím riêng)
document.addEventListener('keydown', (e) => {
  if (app.sess || (e.key !== 'Enter' && e.key !== ' ') || !e.target.matches('[role][tabindex]')) return;
  e.preventDefault();
  e.target.click();
});

document.addEventListener('click', (e) => {
  const g = e.target.closest('[data-go]');
  if (g) {
    e.preventDefault();
    go(g.dataset.go);
  }
});
