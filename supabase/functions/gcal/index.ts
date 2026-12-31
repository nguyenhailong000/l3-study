// Hàm máy chủ giữ kết nối Google Calendar của từng người. Chỉ chủ app và người được mời dùng được.
// Cần hai secret GOOGLE_CLIENT_ID và GOOGLE_CLIENT_SECRET (cùng client đang dùng để đăng nhập).
import { accessToken, editEvent, sync } from './core.js';

const URL_ = Deno.env.get('SUPABASE_URL')!;
const ADMIN = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
// dán secret hay dính khoảng trắng, mà Google thì coi là client lạ
const env = (k: string) => (Deno.env.get(k) || '').trim();
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: CORS });

async function db(path: string, method = 'GET', body?: unknown) {
  const r = await fetch(`${URL_}/rest/v1/${path}`, {
    method,
    headers: { apikey: ADMIN, Authorization: 'Bearer ' + ADMIN, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw new Error(`database ${r.status}`);
  return method === 'GET' ? r.json() : null;
}

/* Ai đang gọi: hỏi Supabase Auth, không tin nội dung thẻ tự đọc */
async function who(req: Request) {
  const r = await fetch(`${URL_}/auth/v1/user`, {
    headers: { apikey: ADMIN, Authorization: req.headers.get('Authorization') || '' },
  });
  if (!r.ok) return null;
  const u = await r.json();
  if ((await db(`content?host=eq.${u.id}&select=host`)).length) return u.id;
  const g = (u.identities || []).find((i: any) => i.provider === 'google' && String(i.identity_data?.email_verified) === 'true');
  const email = g?.identity_data?.email?.toLowerCase();
  return email && (await db(`invites?email=eq.${encodeURIComponent(email)}&select=email`)).length ? u.id : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
  try {
    const user = await who(req);
    if (!user) return reply({ error: 'not allowed' }, 403);
    const body = await req.json().catch(() => ({}));
    if (body.connect) {
      await db('google_link', 'POST', { user_id: user, refresh_token: String(body.connect), updated_at: new Date().toISOString() });
    }
    const [link] = await db(`google_link?user_id=eq.${user}&select=refresh_token,study_cal`);
    if (!link) return reply({ connected: false });
    const token = await accessToken(fetch, env('GOOGLE_CLIENT_ID'), env('GOOGLE_CLIENT_SECRET'), link.refresh_token);
    if (!token) {
      await db(`google_link?user_id=eq.${user}`, 'DELETE');
      return reply({ connected: false });
    }
    if (body.edit) await editEvent(fetch, token, body.edit, body.tz);
    const sessions = Array.isArray(body.sessions) ? body.sessions.slice(0, 240) : undefined;
    const out = await sync(fetch, token, { study: link.study_cal, sessions, until: body.until, tz: body.tz });
    if (out.study !== link.study_cal) await db(`google_link?user_id=eq.${user}`, 'PATCH', { study_cal: out.study });

    // Chỉ ghi khi lịch thật sự đổi, để app không vẽ lại vô ích
    const [old] = await db(`calendar?user_id=eq.${user}&select=data`);
    const same = old && JSON.stringify([old.data.cals, old.data.raw, old.data.color]) === JSON.stringify([out.cals, out.raw, out.color]);
    const data = same ? old.data : { at: new Date().toISOString(), cals: out.cals, raw: out.raw, color: out.color };
    if (!same) await db('calendar', 'POST', { user_id: user, data, updated_at: data.at });
    return reply({ connected: true, wrote: out.wrote, data });
  } catch (e) {
    console.error(e);
    // token cũ chỉ có quyền đọc: app cần biết để mời nối lại
    if (/insufficient.*scope/i.test((e as Error).message)) return reply({ message: 'scope' }, 403);
    return reply({ message: String((e as Error).message || e) }, 502);
  }
});
