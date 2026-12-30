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
      name: s.user.user_metadata?.full_name || '',
      google: !!s.user.app_metadata?.providers?.includes('google'),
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

/* ---------- đăng nhập bằng Google ----------
   Sang trang Google rồi quay về app kèm mã dùng một lần. Mã chỉ đổi được thẻ đăng nhập
   khi đi cùng chuỗi bí mật nằm trên chính máy này (PKCE), nên người khác lấy được mã cũng vô ích. */
const SECRET = 'cfa3app-pkce';
const b64 = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf))).replace(
    /[+/=]/g,
    (c) => ({ '+': '-', '/': '_' })[c] || '',
  );
/* Google chỉ quay về được trang https hoặc localhost */
export const googleOn = () => !!CLOUD.google && isSecureContext && location.protocol.startsWith('http');
const GCAL = 'cfa3app-gcal'; // đang xin quyền lịch
const SCOPES =
  'https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/calendar.app.created';
/* calendar: xin thêm quyền lịch và mã làm mới, để máy chủ đồng bộ được khi app đang đóng phiên */
export async function startGoogle(email, calendar) {
  if (calendar) localStorage.setItem(GCAL, '1');
  else localStorage.removeItem(GCAL);
  const secret = b64(crypto.getRandomValues(new Uint8Array(48)));
  localStorage.setItem(SECRET, secret);
  const q = new URLSearchParams({
    provider: 'google',
    redirect_to: location.origin + location.pathname,
    code_challenge: b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))),
    code_challenge_method: 's256',
    ...(email ? { login_hint: email } : { prompt: 'select_account' }),
    ...(calendar && { scopes: SCOPES, access_type: 'offline', prompt: 'consent' }),
  });
  location.assign(`${CLOUD.url}/auth/v1/authorize?${q}`);
}
/* Gọi khi mở app. Trả về true nếu vừa đăng nhập xong. */
export async function finishGoogle() {
  const q = new URLSearchParams(location.search);
  const code = q.get('code');
  const error =
    q.get('error_description') || new URLSearchParams(location.hash.slice(1)).get('error_description');
  if (!code && !error) return false;
  history.replaceState(null, '', location.pathname);
  const secret = localStorage.getItem(SECRET);
  localStorage.removeItem(SECRET);
  if (!secret) return false; // không phải do máy này bấm đăng nhập
  if (error) throw new Error(error);
  const body = json('POST', { auth_code: code, code_verifier: secret });
  const s = await (await call('/auth/v1/token?grant_type=pkce', body)).json();
  // Đang đăng nhập mà nối nhầm Gmail khác: giữ nguyên tài khoản đang dùng
  if (login() && login().id !== s.user.id)
    throw new Error(`${s.user.email} không phải Gmail của tài khoản đang dùng (${login().email})`);
  keep(s);
  const wanted = localStorage.getItem(GCAL);
  localStorage.removeItem(GCAL);
  if (wanted) {
    if (!s.provider_refresh_token) throw new Error('Google chưa trả quyền lịch, hãy bấm nối lại');
    await gcal({ connect: s.provider_refresh_token });
  }
  return true;
}
/* Hàm máy chủ đồng bộ Google Calendar */
export const gcal = async (body) => (await authed('/functions/v1/gcal', json('POST', body))).json();

/* Thẻ đăng nhập sống một giờ, hết hạn thì tự đổi thẻ mới, nên chỉ phải đăng nhập một lần.
   Mỗi mã đổi thẻ chỉ dùng được một lần: các tab xếp hàng, tab sau dùng luôn thẻ tab trước vừa đổi. */
const inLine = (f) => (navigator.locks ? navigator.locks.request('cfa3app-renew', f) : f());
let renewing;
const renew = (old = login().token) =>
  (renewing ??= inLine(async () => {
    const now = login();
    if (!now) throw new Error('đã đăng xuất');
    if (now.token !== old) return;
    try {
      const body = json('POST', { refresh_token: now.refresh });
      keep(await (await call('/auth/v1/token?grant_type=refresh_token', body)).json());
    } catch (e) {
      // Chỉ đăng xuất khi server nói rõ mã đã hỏng, không phải khi mất mạng hay server bận
      if (!(e.status >= 400 && e.status < 500) || [408, 429].includes(e.status)) throw e;
      // Thẻ tab kia vừa đổi có thể đến tab này chậm một nhịp
      await new Promise((ok) => setTimeout(ok, 500));
      if (login()?.token !== now.token) return;
      signOut();
      throw e;
    }
  }).finally(() => (renewing = null)));

async function authed(path, opt = {}) {
  if (Date.now() > login().until) await renew();
  let token;
  const go = () => {
    token = login().token;
    return call(path, { ...opt, headers: { ...opt.headers, Authorization: 'Bearer ' + token } });
  };
  try {
    return await go();
  } catch (e) {
    if (e.status !== 401) throw e;
    await renew(token);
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

/* ---------- dữ liệu học: chủ app gửi lên, người được mời đọc cùng ---------- */
/* { host, at }: ai là chủ và bản hiện có. Không có dòng nào nghĩa là tài khoản này chưa được mời. */
export const readStudy = async () => (await (await authed('/rest/v1/content?select=host,at')).json())[0];
export const NOTINVITED =
  'Tài khoản này chưa được mời. Hãy nhờ chủ app thêm đúng địa chỉ Gmail của bạn, rồi đăng nhập bằng Google';

const file = (kind, host) => `/storage/v1/object/${kind}study/${host}/l3-study-data.json.gz`;
export async function uploadContent(data) {
  const zip = new Blob([JSON.stringify(data)]).stream().pipeThrough(new CompressionStream('gzip'));
  await authed(file('', login().id), {
    method: 'POST',
    body: await new Response(zip).blob(),
    headers: { 'Content-Type': 'application/gzip', 'x-upsert': 'true' },
  });
  const at = Date.now();
  await authed('/rest/v1/content?host=eq.' + login().id, json('PATCH', { at }));
  return at;
}
/* Lịch Google của riêng mình: mỗi người chỉ đọc được dòng của mình */
export const readCalendar = async () =>
  (await (await authed('/rest/v1/calendar?select=data')).json())[0]?.data;
export async function downloadContent({ host, at }) {
  const r = await authed(file('authenticated/', host) + '?v=' + at);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).json();
}
