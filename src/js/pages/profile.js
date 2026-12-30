// Tab Profile: ngày thi, hiển thị, đồng bộ Obsidian, backup.
import { accountCard, content, wipe, wireAccount } from '../account.js';
import { merge } from '../backup.js';
import { login } from '../cloud.js';
import { kv } from '../db.js';
import { $, $$, esc, main, page, toast } from '../dom.js';
import { ic } from '../icons.js';
import { go } from '../router.js';
import { KEY, PHONE, S, app, save } from '../state.js';
import { daysLeft, ordered } from '../stats.js';
import { pick, sync } from '../sync.js';
import { look, motion, setMotion, systemStill } from '../theme.js';

export async function dataPage() {
  let info = null,
    dir = null;
  try {
    info = await kv('info');
    dir = await kv('dir');
  } catch (e) {}
  if (app.cur !== 'profile') return;
  const L = ordered(),
    ll = L.filter((n) => !S.learned[n.id]).length,
    dl = daysLeft();
  let pt = 'Nhập ngày thi để tính nhịp học cần thiết.';
  if (dl != null) {
    const w = Math.max(1, Math.floor(dl / 7));
    pt = `Còn <b>${dl}</b> ngày. Để xong ${ll} LM còn lại và chừa 6 tuần luyện mock, cần khoảng <b>${w > 6 ? Math.ceil((ll / (w - 6)) * 10) / 10 : ll}</b> LM mỗi tuần.`;
  }
  page(`<div class="top">
    <h1 class="grow">Profile</h1>
    <span class="ib ava">${ic('profile')}</span>
  </div>
  <div class="homeg">
    <div>${accountCard()}
<div class="card">
        <h2 style="margin-top:0">Study plan</h2>
        <div class="row">
          <label class="sm">Exam date <input type="date" id="exd" value="${esc(S.exam)}"></label><label class="sm">LM mỗi tuần <input type="number" id="pace" min="1" max="8" value="${S.pace}" style="width:76px"></label>
        </div>
        <p class="sm" style="margin-bottom:0">${pt}</p>
      </div>
<div class="card">
        <h2 style="margin-top:0">Display</h2>
        <div class="seg" style="margin:0 0 12px"><button data-th="0" class="${S.dark ? '' : 'on'}">Light</button><button data-th="1" class="${S.dark ? 'on' : ''}">Dark</button>
    </div>
    <div class="row">
      <span class="grow">Cỡ chữ</span><button data-go="smaller">A−</button><button data-go="bigger">A+</button>
    </div>
    <p style="margin:14px 0 6px">Chuyển động</p>
    <div class="seg" style="margin:0">${[
      ['auto', 'Theo máy'],
      ['on', 'Bật'],
      ['off', 'Tắt'],
    ]
      .map(([k, t]) => `<button data-mo="${k}" class="${motion() === k ? 'on' : ''}">${t}</button>`)
      .join('')}</div>
    ${systemStill() ? '<p class="sm mut">Máy này đang tắt hiệu ứng chuyển động, nên "Theo máy" cũng là tắt. Chọn Bật để app vẫn chuyển động.</p>' : ''}
  </div>
<div class="card">
    <h2 style="margin-top:0">Phone app</h2>${
      PHONE
        ? `<p class="sm">Dữ liệu đang nằm trong máy này, học được khi không có mạng. Khi có file dữ liệu mới từ máy tính, nạp ở đây; tiến độ hai bên được gộp lại.</p>
  <label class="sm">Nạp file dữ liệu mới: <input type="file" id="pdata" accept=".json,application/json"></label>`
        : `<p class="sm">Tạo một file gồm câu hỏi, note hiện tại và tiến độ, để nạp vào app trên điện thoại. File chỉ nằm trên máy của bạn.</p>
  <button class="pri" id="pfile">Tạo file cho điện thoại</button>`
    }</div>
  </div>
  <div>
<div class="card" ${PHONE && !window.showDirectoryPicker && !matchMedia('(pointer: fine)').matches ? 'hidden' : ''}><h2 style="margin-top:0">Obsidian notes</h2>
    <p>Chọn thư mục <b>CFA L3</b> trong vault. ${
      window.showDirectoryPicker
        ? 'Khi trình duyệt hỏi quyền, hãy cho phép <b>mỗi lần truy cập</b>: từ đó app tự đọc note mới mỗi khi bạn mở app hoặc quay lại app.'
        : 'Trình duyệt này không cho app tự đọc lại thư mục, nên sau khi sửa note bạn phải chọn lại. Muốn tự động: dùng Chrome hoặc Edge, còn trong Brave thì bật <b>brave://flags/file-system-access-api</b> rồi mở lại Brave.'
    } App chỉ đọc, không sửa gì trong vault.</p>
<p class="sm mut">${info ? `Lần đồng bộ gần nhất: ${new Date(info.at).toLocaleString('vi-VN')} · ${info.n} note` : 'Chưa đồng bộ lần nào: đang dùng bản notes đóng gói sẵn.'}</p>
    <div class="row">${window.showDirectoryPicker ? `${dir ? '<button class="pri" id="again">Đồng bộ lại</button><button id="pick">Đổi thư mục</button>' : '<button class="pri" id="pick">Chọn thư mục vault</button>'}` : ''}<label class="sm">Chọn thư mục (cách 2): <input type="file" id="fold" webkitdirectory></label>
    </div>
  </div>
<div class="card">
    <h2 style="margin-top:0">Backup</h2>
    <p class="sm">Tiến độ lưu trong trình duyệt của máy này. Trước khi đổi máy hoặc xóa dữ liệu trình duyệt, hãy tải file backup. Khi nạp file, app gộp tiến độ: câu nào làm sau thì lấy kết quả đó.</p>
    <div class="row">
      <button class="pri" id="ex">Tải file backup</button><label class="sm">Nạp và gộp: <input type="file" id="imp" accept=".json"></label><button id="rst">Xóa toàn bộ tiến độ</button>
    </div>
  </div>
  </div>
  </div>`);
  $$('[data-th]', main).forEach(
    (b) =>
      (b.onclick = () => {
        S.dark = b.dataset.th === '1';
        save();
        look();
        $$('[data-th]', main).forEach((x) => x.classList.toggle('on', x === b));
      }),
  );
  $$('[data-mo]', main).forEach(
    (b) =>
      (b.onclick = () => {
        setMotion(b.dataset.mo);
        dataPage();
      }),
  );
  $('#exd').onchange = (e) => {
    S.exam = e.target.value;
    save();
    dataPage();
  };
  $('#pace').onchange = (e) => {
    S.pace = Math.min(8, Math.max(1, +e.target.value || 2));
    save();
    dataPage();
  };
  if ($('#pick')) $('#pick').onclick = () => pick(false);
  if ($('#again')) $('#again').onclick = () => pick(true);
  if ($('#pfile')) $('#pfile').onclick = phoneFile;
  if ($('#pdata')) $('#pdata').onchange = (e) => window.loadData(e.target.files[0]);
  if ($('#fold'))
    $('#fold').onchange = (e) =>
      sync([...e.target.files].map((f) => ({ path: f.webkitRelativePath, file: f })));
  $('#ex').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' }));
    a.download = 'cfa-l3-progress-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
  };
  $('#imp').onchange = (e) => {
    e.target.files[0].text().then((t) => {
      try {
        const o = JSON.parse(t);
        if (!o.ans) throw 0;
        merge(o);
        save();
        look();
        toast('Đã gộp tiến độ từ file.');
        go('home');
      } catch (x) {
        alert('File không đúng định dạng backup.');
      }
    });
  };
  $('#rst').onclick = async () => {
    const all = login() ? ' trên mọi máy đang dùng tài khoản này' : '';
    if (!confirm(`Xóa hết tiến độ, câu sai và đánh dấu${all}?`)) return;
    try {
      await wipe();
      localStorage.removeItem(KEY);
      location.reload();
    } catch (x) {
      toast('Chưa xóa gì, vì không xóa được trên tài khoản: ' + x.message);
    }
  };
  wireAccount(dataPage);
}

function phoneFile() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify({ ...content(), progress: S })], {
      type: 'application/json',
    }),
  );
  a.download = 'l3-study-data.json';
  a.click();
  toast('Đã tạo l3-study-data.json. Chuyển file này sang điện thoại rồi mở trong app.');
}
