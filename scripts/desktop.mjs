// Gộp cả app và dữ liệu thành một file HTML mở được trên máy tính, không cần mạng.
// Chạy: npm run desktop. Kết quả nằm trong private/, không lên GitHub.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const safe = (js) => js.replace(/<\/(script)/gi, '<\\/$1');

const data = read('private/l3-study-data.json');
const out = await build({
  root,
  configFile: false,
  logLevel: 'warn',
  build: {
    write: false,
    target: 'es2022',
    lib: { entry: path.join(root, 'src/js/ui.js'), formats: ['iife'], name: 'L3App' },
  },
});
const js = [out].flat()[0].output[0].code;

const page = read('index.html');
const css = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g)]
  .map((m) => read(m[1]))
  .join('\n')
  .replace(/url\(['"]?\.\.\/fonts\/([^)'"]+)['"]?\)/g, (m, f) => {
    const b = fs.readFileSync(path.join(root, 'src/fonts', f)).toString('base64');
    return `url(data:font/woff2;base64,${b})`;
  });
// Dữ liệu tạo từ app có thể kèm tiến độ; file máy tính dùng tiến độ đã lưu trong trình duyệt
const { progress, ...clean } = JSON.parse(data);
if (css.length < 10000) throw new Error('Không gộp được CSS từ index.html');
const tag = (s) => `<script>${safe(s)}</script>\n`;
const html = page
  .replace(/\s*<link rel="(manifest|apple-touch-icon|icon)"[^>]*>/g, '')
  .replace(/\s*<meta name="(apple-|mobile-|robots|theme)[^>]*>/g, '')
  .replace(/\s*<meta\s+http-equiv="Content-Security-Policy"[\s\S]*?\/>/, '') // bản một file chạy mã viết thẳng trong trang
  .replace('<title>L3 Study</title>', '<title>CFA Level III Study</title>')
  .replace(/\s*<!--[\s\S]*?-->/g, '')
  .replace(/(\s*<link rel="stylesheet"[^>]*>)+/, () => `\n<style>\n${css}</style>`)
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () =>
      tag(read('vendor/markdown-it.min.js')) +
      tag(read('vendor/katex.min.js')) +
      tag('window.DATA=' + JSON.stringify(clean).replace(/<\//g, '<\\/')) +
      ['titles', 'core', 'prac', 'views', 'hoc', 'edit', 'chart', 'lich', 'real', 'motion']
        .map((f) => `<script type="text/plain" id="ui-${f}">${safe(read(`src/ui/${f}.js`))}</script>\n`)
        .join('') +
      tag(js),
  );
const to = path.join(root, 'private/CFA-L3-Study-App.html');
fs.writeFileSync(to, html);
console.log(`Đã tạo ${path.relative(root, to)} (${(Buffer.byteLength(html) / 1e6).toFixed(1)} MB)`);
