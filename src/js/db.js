// Bộ nhớ IndexedDB trên máy: dữ liệu học, note đã đồng bộ, thư mục vault.
let db;
const open = () =>
  (db ??= new Promise((ok, no) => {
    const r = indexedDB.open('cfa3app', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => {
      // Safari trên iPhone có thể tự đóng kết nối khi app chạy nền: lần sau mở lại
      r.result.onclose = () => (db = null);
      ok(r.result);
    };
    r.onerror = () => {
      db = null;
      no(r.error);
    };
  }));

async function run(mode, f) {
  const go = async () => {
    const t = (await open()).transaction('kv', mode);
    const r = f(t.objectStore('kv'));
    return new Promise((ok, no) => {
      t.oncomplete = () => ok(r && r.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  };
  try {
    return await go();
  } catch (e) {
    if (e.name !== 'InvalidStateError') throw e;
    db = null; // kết nối đã bị đóng
    return go();
  }
}
export const kv = (k) => run('readonly', (s) => s.get(k));
/* ghi nhiều khóa một lần: hoặc xong tất cả, hoặc không đổi gì */
export const put = (o) =>
  run('readwrite', (s) => {
    for (const k in o) s.put(o[k], k);
  });
