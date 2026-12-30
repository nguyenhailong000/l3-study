// Tìm câu hỏi.
import { $, page } from '../dom.js';
import { ic } from '../icons.js';
import { listTable, wireList } from './review.js';
import { Q } from '../state.js';

export function search() {
  page(`<div class="top">
    <button class="ib" data-go="topics" aria-label="Quay lại">${ic('left')}</button>
    <h1 class="grow">Search</h1>
  </div>
  <div class="card">
    <input id="kw" style="width:100%" placeholder="Ví dụ: immunization, soft dollar, roll yield">
  </div>
  <div id="out" style="margin-top:14px"></div>`);
  const run = () => {
    const k = (search.kw = $('#kw').value).trim().toLowerCase();
    if (k.length < 3) {
      $('#out').innerHTML = '';
      return;
    }
    const L = Object.values(Q).filter((q) => q.s.toLowerCase().includes(k));
    $('#out').innerHTML = `<div class="card">${L.length} câu${listTable(L.slice(0, 200))}</div>`;
    wireList(L, 'Kết quả tìm: ' + k, {});
  };
  $('#kw').oninput = run;
  if (search.kw) {
    $('#kw').value = search.kw; // quay lại từ một câu hỏi: giữ kết quả đang xem
    run();
  }
  $('#kw').focus();
}
