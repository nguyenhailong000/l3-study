// Kiểm tra trước khi đưa lên GitHub. Chạy tay: npm run check
// 1. sw.js phải liệt kê đủ file của app, nếu không app sẽ thiếu file khi không có mạng.
// 2. Không file nào được chứa câu hỏi, đáp án hoặc note.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e9 });
const commit = process.argv.includes('--commit');

/* ---------- danh sách file trong sw.js ---------- */
const walk = (d) =>
  fs
    .readdirSync(d, { withFileTypes: true })
    .flatMap((f) => (f.isDirectory() ? walk(`${d}/${f.name}`) : [`${d}/${f.name}`]));
const files = [
  './',
  'index.html',
  'manifest.webmanifest',
  ...fs.readdirSync('.').filter((f) => /^icon-.*\.png$/.test(f)),
  ...walk('src'),
  ...walk('vendor'),
].filter((f) => f === './' || /\.(html|js|css|woff2|png|webmanifest)$/.test(f));
const old = fs.readFileSync('sw.js', 'utf8');
const next = old.replace(
  /const FILES = \[[\s\S]*?\];/,
  `const FILES = [\n${files.map((f) => `  '${f}',`).join('\n')}\n];`,
);
if (next !== old) {
  fs.writeFileSync('sw.js', next);
  console.log('Đã cập nhật danh sách file trong sw.js.');
  if (commit) git('add', 'sw.js');
}

/* ---------- chặn dữ liệu riêng ---------- */
const bad = [];
const list = commit
  ? git('diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z').split('\0').filter(Boolean)
  : git('ls-files', '-co', '--exclude-standard', '-z')
      .split('\0')
      .filter((f) => f && fs.existsSync(f));

// Đoạn chữ dài lấy từ dữ liệu trên máy, dùng để dò xem có đoạn nào lọt vào mã không
const DATA = 'private/l3-study-data.json';
const pieces = new Set();
if (fs.existsSync(DATA)) {
  const visit = (o) => {
    if (typeof o === 'string')
      for (const t of o.replace(/<[^>]+>/g, '\n').split('\n')) {
        const s = t.replace(/\s+/g, ' ').trim();
        if (s.length >= 40) pieces.add(s);
      }
    else if (o && typeof o === 'object') Object.values(o).forEach(visit);
  };
  const { SETS, VIG, BODIES } = JSON.parse(fs.readFileSync(DATA, 'utf8'));
  visit([SETS, VIG, BODIES]);
}
// Khóa "secret" hoặc "service_role" bỏ qua mọi quy tắc quyền, nên không được lên repo
const secret = (t) =>
  /sb_secret_\w{10}/.test(t) ||
  (t.match(/eyJ[\w-]+\.eyJ[\w-]+/g) || []).some((k) =>
    Buffer.from(k.split('.')[1], 'base64url').includes('service_role'),
  );
for (const f of list) {
  if (/^private\/(?!README\.md$)|\.(pdf|epub|zip|docx?)$/i.test(f))
    bad.push(`${f}: loại file không được đưa lên`);
  if (/\.(png|woff2|jpe?g|webp)$/i.test(f)) continue;
  const text = commit ? git('show', `:${f}`) : fs.readFileSync(f, 'utf8');
  if (secret(text)) bad.push(`${f}: có khóa bí mật của Supabase`);
  if (/"kind"\s*:\s*"l3study"/.test(text)) bad.push(`${f}: là file dữ liệu`);
  const flat = text.replace(/\s+/g, ' ');
  for (const s of pieces)
    if (flat.includes(s)) {
      bad.push(`${f}: có đoạn "${s.slice(0, 60)}…" của dữ liệu`);
      break;
    }
}
if (bad.length) {
  console.error('DỪNG LẠI, các file sau không được đưa lên GitHub:\n  ' + bad.join('\n  '));
  process.exit(1);
}
console.log(
  `Ổn: ${list.length} file, ` +
    (pieces.size
      ? `đã dò ${pieces.size} đoạn nội dung, không lọt đoạn nào.`
      : 'chưa có private/l3-study-data.json nên chỉ kiểm tra loại file.'),
);
