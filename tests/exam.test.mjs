import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// lich.js là script thường, nên lấy đúng dòng isEx ra để thử
const src = readFileSync(new URL('../src/ui/lich.js', import.meta.url), 'utf8');
const isEx = new Function(`${src.match(/^const isEx = [\s\S]*?;$/m)[0]} return isEx;`)();

test('chỉ sự kiện thi thật mới được coi là ngày thi', () => {
  assert(isEx({ t: 'CFA Level III exam' }));
  assert(isEx({ t: 'Thi CFA L3' }));
  assert(isEx({ t: 'CFA Level III exam, registration confirmed' }));
  assert(isEx({ t: 'Thi CFA L3 (đã đăng ký)' }));
  for (const t of ['Đăng ký thi CFA', 'CFA exam registration', 'CFA mock exam', 'Lệ phí thi CFA'])
    assert(!isEx({ t }), t);
});
