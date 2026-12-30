// Đọc note từ thư mục Obsidian (chỉ đọc) và lưu trong trình duyệt.
import { shareNotes } from './account.js';
import { kv, put } from './db.js';
import { esc, toast } from './dom.js';
import { BODIES, NB, VER, app, notesReady, setNote } from './state.js';

/* Hai thư viện này chỉ cần khi đọc file Obsidian, nên lúc đó mới tải (bản một file đã có sẵn) */
const script = (u) =>
  new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = u;
    s.onload = ok;
    s.onerror = () => no(new Error('không tải được ' + u));
    document.body.append(s);
  });
const libs = () =>
  Promise.all([
    window.markdownit || script('vendor/markdown-it.min.js'),
    window.katex || script('vendor/katex.min.js'),
  ]);
function renderMD(src, img) {
  const md = markdownit({ html: true, linkify: false, breaks: false });
  const store = [];
  const keep = (h) => `\u0001${store.push(h) - 1}\u0002`;
  const math = (t, d) => {
    try {
      return katex.renderToString(t, {
        output: 'mathml',
        displayMode: d,
        throwOnError: false,
        strict: 'ignore',
      });
    } catch (e) {
      return '<code>' + esc(t) + '</code>';
    }
  };
  src = src.replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n/, '');
  src = src.replace(/```[\s\S]*?```|`[^`\n]+`/g, (m) => keep(md.render(m).replace(/^<p>|<\/p>\n$/g, '')));
  src = src.replace(/\$\$([\s\S]+?)\$\$/g, (m, t) => keep(math(t.replace(/\n>\s?/g, '\n'), true)));
  src = src.replace(/(?<![\\$])\$(?=\S)((?:\\.|[^$\n])+?)(?<=\S)\$(?!\d)/g, (m, t) =>
    keep(math(t.replace(/\\\|/g, '|'), false)),
  );
  src = src.replace(/!\[\[([^\]|]+)(?:\\?\|(\d+))?[^\]]*\]\]/g, (m, n, w) => keep(img(n, w)));
  src = src.replace(/!\[[^\]]*\]\(((?!https?:)[^)]+)\)/g, (m, n) => keep(img(n)));
  src = src.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, a, b) => b || a);
  let h = md.render(src);
  for (let k = 0; k < 3; k++) h = h.replace(/\u0001(\d+)\u0002/g, (m, i) => store[+i]);
  return h;
}

const codeOf = (p) => {
  const d = p.split('/'),
    f = d.pop();
  for (const x of d.reverse()) {
    const c = codeOf1(x);
    if (c !== 'OTHER') return c;
  }
  return codeOf1(f);
};
const codeOf1 = (p) => {
  const s = p.toLowerCase();
  return /asset.?alloc/.test(s)
    ? 'AA'
    : /construct/.test(s)
      ? 'PC'
      : /deriv/.test(s)
        ? 'DER'
        : /perf/.test(s)
          ? 'PERF'
          : /ethic/.test(s)
            ? 'ETH'
            : /(^|\/)pm(\/| |-|$)|pathway|portfolio management/.test(s)
              ? 'PM'
              : 'OTHER';
};
const dataURL = (f) =>
  new Promise((ok) => {
    const r = new FileReader();
    r.onload = () => ok(r.result);
    r.readAsDataURL(f);
  });
async function importVault(files) {
  /* files: [{path, file}] */
  const imgs = {};
  for (const x of files)
    if (/\.(png|jpe?g|webp|svg|gif)$/i.test(x.path)) imgs[x.path.split('/').pop().toLowerCase()] = x.file;
  const out = [],
    missing = new Set();
  const used = {};
  const mds = files
    .filter((x) => /\.md$/i.test(x.path) && !/(^|\/)\./.test(x.path) && !/backup|_truoc|trash/i.test(x.path))
    .sort((a, b) => b.file.lastModified - a.file.lastModified);
  for (const x of mds) {
    const text = await x.file.text();
    if (!text.trim()) continue;
    const name = x.path.split('/').pop().replace(/\.md$/i, '');
    const code = codeOf(x.path);
    const mm = name.match(/(?:^|\b)(?:LM|Module)\s*0*(\d+)/i);
    let lm = mm ? +mm[1] : 0;
    let id = code !== 'OTHER' && lm ? code + lm : null;
    if (!id || used[id]) {
      id = code + '-x' + out.length;
      lm = 0;
    }
    used[id] = 1;
    const cache = {};
    const need = [...text.matchAll(/!\[\[([^\]|\\]+)|!\[[^\]]*\]\(([^)]+)\)/g)].map((m) =>
      decodeURIComponent((m[1] || m[2]).trim())
        .split('/')
        .pop()
        .toLowerCase(),
    );
    for (const k of need) if (imgs[k]) cache[k] = await dataURL(imgs[k]);
    let h = renderMD(text, (n, w) => {
      const k = decodeURIComponent(n.trim()).split('/').pop().toLowerCase();
      if (!cache[k]) {
        missing.add(k);
        return `<em>[thiếu hình ${esc(k)}]</em>`;
      }
      return `<img loading="lazy" ${w ? `width="${w}"` : ''} src="${cache[k]}">`;
    });
    if (/<h2>/.test(h)) h = h.replace(/<(\/?)h([2-4])>/g, (m, s, k) => `<${s}h${+k + 1}>`);
    let c = 0;
    h = h.replace(/<(h[34])>/g, (m, t) => `<${t} id="${id}-s${c++}">`);
    const old = NB[id];
    out.push({
      id,
      code,
      lm,
      title: old ? old.title : name.replace(/^(?:LM|Module)\s*\d+\s*[-.:]?\s*/i, '') || name,
      html: h,
      at: x.file.lastModified,
    });
  }
  return { notes: out, missing: [...missing] };
}

/* Bài đã có bản tương tác thì note đọc từ Obsidian không ghi đè lên */
const fixed = (id) => (BODIES[id] || '').includes('<script type="text/x-scn">');
export const applyNotes = (list) => list.forEach((n) => fixed(n.id) || setNote(n, n.html));

/* tên, giờ sửa và cỡ của mọi file: giống lần trước thì khỏi đọc lại */
const stamp = (files) =>
  files
    .map((f) => `${f.path}:${f.file.lastModified}:${f.file.size}`)
    .sort()
    .join('|');
/* Tự đọc lại thư mục Obsidian khi mở app hoặc quay lại app, nếu Chrome đã được cho phép */
let reading = false;
export async function autoVault() {
  if (reading || app.sess) return;
  reading = true;
  try {
    const h = await kv('dir');
    if (!h || !h.queryPermission || (await h.queryPermission({ mode: 'read' })) !== 'granted') return;
    const files = await walk(h, '', []);
    const info = await kv('info');
    if (!info || info.ver !== VER || info.stamp !== stamp(files)) await sync(files, true);
  } finally {
    reading = false;
  }
}

export async function sync(files, quiet) {
  await libs();
  await notesReady;
  const r = await importVault(files);
  if (!r.notes.length) {
    toast('Không thấy file .md nào trong thư mục này.');
    return;
  }
  // Tự đồng bộ lúc mở app: chỉ vẽ lại trang khi note thật sự đổi, để không nhảy về đầu trang đang đọc
  const changed = r.notes.some(
    (n) => !fixed(n.id) && (BODIES[n.id] !== n.html || !NB[n.id] || NB[n.id].title !== n.title),
  );
  applyNotes(r.notes);
  const info = { at: Date.now(), n: r.notes.length, missing: r.missing.length, stamp: stamp(files) };
  try {
    await put({ notes: r.notes, info: { ...info, ver: VER } });
  } catch (e) {
    toast('Đã cập nhật, nhưng trình duyệt không lưu được: lần mở sau phải đồng bộ lại.');
  }
  if (!quiet || r.missing.length)
    toast(
      `Đã đồng bộ ${r.notes.length} note từ Obsidian.` +
        (r.missing.length ? ` Thiếu ${r.missing.length} hình: ${r.missing.slice(0, 4).join(', ')}` : ''),
    );
  if (!app.sess && (changed || !quiet)) app.redraw?.();
  if (changed) await shareNotes();
}

export async function walk(dir, path, out) {
  for await (const [name, h] of dir.entries()) {
    if (name.startsWith('.')) continue;
    const p = path ? path + '/' + name : name;
    if (h.kind === 'directory') await walk(h, p, out);
    else if (/\.(md|png|jpe?g|webp|svg|gif)$/i.test(name)) out.push({ path: p, file: await h.getFile() });
  }
  return out;
}

export async function pick(again) {
  try {
    let h = again ? await kv('dir') : null;
    if (h) {
      if ((await h.requestPermission({ mode: 'read' })) !== 'granted') return;
    } else {
      h = await showDirectoryPicker();
      try {
        await put({ dir: h });
      } catch (e) {}
    }
    await sync(await walk(h, '', []));
  } catch (e) {
    if (e.name !== 'AbortError')
      toast('Không đọc được thư mục: ' + e.message + '. Dùng nút "Chọn thư mục (cách 2)".');
  }
}
