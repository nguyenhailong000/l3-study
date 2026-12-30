// Gọi Supabase: đăng nhập, bảng progress, bucket study. Không biết gì về màn hình hay câu hỏi.
import { CLOUD } from './config.js';

const KEY = 'cfa3app-login';
export const MEMO = 'cfa3app-sync'; // account.js ghi nhớ lần đồng bộ trước ở đây
export const NEWDATA = 'cfa3app-newdata'; // có khi máy này vừa có câu hỏi hoặc note mới, chưa gửi lên
export const cloudOn = () => !!(CLOUD.url && CLOUD.key);
export const login = () => JSON.parse(localStorage.getItem(KEY) || 'null');
const keep = (s) =>
  localStorage.setItem(
    KEY,
    JSON.stringify({
      token: s.access_token,
      refresh: s.refresh_token,
      until: Date.now() + (s.expires_in - 60) * 1000,
      id: s.user.id,
      email: s.user.email,
    }),
  );
export const signOut = () => localStorage.removeItem(KEY);

async function call(path, { headers, ...opt } = {}) {
  const r = await fetch(CLOUD.url + path, {
    cache: 'no-store',
    ...opt,
    headers: { apikey: CLOUD.key, ...headers },
  });
  if (r.ok) return r;
  const b = await r.json().catch(() => ({}));
  throw Object.assign(new Error(b.msg || b.message || b.error_description || `HTTP ${r.status}`), {
    status: r.status,
  });
}
const json = (method, body, headers) => ({
  method,
  body: JSON.stringify(body),
  headers: { 'Content-Type': 'application/json', ...headers },
});

export async function signIn(email, password) {
  keep(await (await call('/auth/v1/token?grant_type=password', json('POST', { email, password }))).json());
}

/* Thẻ đăng nhập sống một giờ, hết hạn thì đổi thẻ mới. Nhiều lệnh cùng lúc dùng chung một lần đổi. */
let renewing;
const renew = () =>
  (renewing ??= call(
    '/auth/v1/token?grant_type=refresh_token',
    json('POST', { refresh_token: login().refresh }),
  )
    .then((r) => r.json())
    .then(keep)
    .catch((e) => {
      if (e.status >= 400 && e.status < 500 && e.status !== 429) signOut();
      throw e;
    })
    .finally(() => (renewing = null)));

async function authed(path, opt = {}) {
  if (Date.now() > login().until) await renew();
  const go = () =>
    call(path, { ...opt, headers: { ...opt.headers, Authorization: 'Bearer ' + login().token } });
  try {
    return await go();
  } catch (e) {
    if (e.status !== 401) throw e;
    await renew();
    return go();
  }
}

/* ---------- bảng progress: mỗi người một dòng ---------- */
const mine = () => `/rest/v1/progress?user_id=eq.${login().id}`;
export const readRow = async (cols) => (await (await authed(`${mine()}&select=${cols}`)).json())[0];
/* Chỉ ghi được khi trên mạng vẫn là bản "rev" mình đã đọc. Trả về false nếu máy khác vừa ghi trước. */
export async function writeRow(rev, data) {
  if (rev)
    return (
      (
        await (
          await authed(
            `${mine()}&rev=eq.${rev}&select=rev`,
            json('PATCH', { data, rev: rev + 1 }, { Prefer: 'return=representation' }),
          )
        ).json()
      ).length > 0
    );
  try {
    await authed('/rest/v1/progress', json('POST', { user_id: login().id, data, rev: 1 }));
    return true;
  } catch (e) {
    if (e.status === 409) return false;
    throw e;
  }
}

/* ---------- file dữ liệu học, nén lại, trong thư mục riêng của người dùng ---------- */
const file = (kind) => `/storage/v1/object/${kind}study/${login().id}/l3-study-data.json.gz`;
export async function uploadContent(data) {
  const zip = new Blob([JSON.stringify(data)]).stream().pipeThrough(new CompressionStream('gzip'));
  await authed(file(''), {
    method: 'POST',
    body: await new Response(zip).blob(),
    headers: { 'Content-Type': 'application/gzip', 'x-upsert': 'true' },
  });
  const at = Date.now();
  await authed(mine(), json('PATCH', { content_at: at }));
  return at;
}
export async function downloadContent(at) {
  const r = await authed(file('authenticated/') + '?v=' + at);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
}
