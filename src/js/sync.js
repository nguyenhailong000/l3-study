// Note đã đọc từ Obsidian trước đây (lưu trong trình duyệt) vẫn được dùng khi mở app.
import { BODIES, setNote } from './state.js';

/* Bài đã có bản tương tác thì note đọc từ Obsidian không ghi đè lên */
const fixed = (id) => (BODIES[id] || '').includes('<script type="text/x-scn">');
export const applyNotes = (list) => list.forEach((n) => fixed(n.id) || setNote(n, n.html));
