// Đồng bộ hai chiều với Google Calendar. Không đụng tới Supabase, để thử được bằng Node.
// Tự ghi thì chỉ vào lịch riêng "CFA Study" (id bắt đầu bằng l3s). Lịch khác chỉ sửa khi người dùng bấm trong app (editEvent).
export const STUDY = 'CFA Study';
const API = 'https://www.googleapis.com/calendar/v3';
const DAY = 864e5;

export async function accessToken(f, id, secret, refresh) {
  const r = await f('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: 'refresh_token' }),
  });
  const b = await r.json();
  if (b.error === 'invalid_grant') return null; // người dùng đã gỡ quyền
  if (!b.access_token) throw new Error('Google: ' + (b.error || r.status));
  return b.access_token;
}

function google(f, token) {
  return async (path, method = 'GET', body) => {
    const r = await f(API + path, {
      method,
      headers: { Authorization: 'Bearer ' + token, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    if (r.status === 204) return {};
    const b = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(b.error?.message || 'Google ' + r.status), { status: r.status });
    return b;
  };
}

async function pages(g, path) {
  const out = [];
  let next = '';
  do {
    const b = await g(path + (next && '&pageToken=' + next));
    out.push(...(b.items || []));
    next = b.nextPageToken || '';
  } while (next);
  return out;
}

const enc = encodeURIComponent;
/* màu riêng của sự kiện, theo bảng màu Google Calendar đang hiện */
const COLORS = ['#7986cb', '#33b679', '#8e24aa', '#e67c73', '#f6bf26', '#f4511e', '#039be5', '#616161', '#3f51b5', '#0b8043', '#d50000'];
const pad = (n) => String(n).padStart(2, '0');
/* "2027-01-02" + phút trong ngày (có thể tới 24:00) thành giờ địa phương */
const local = (d, min) => {
  const x = new Date(Date.parse(d + 'T00:00:00Z') + min * 60000);
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}T${pad(x.getUTCHours())}:${pad(x.getUTCMinutes())}:00`;
};
export const eventId = (d) => 'l3s' + d.replaceAll('-', '');

/* giờ địa phương của một múi giờ, dạng "2027-01-02T19:30:00" */
const wall = (ms, tz) => new Date(ms).toLocaleString('sv-SE', { timeZone: tz }).replace(' ', 'T');

/* sessions: [{ d, s, m, title, desc }] của từng ngày, tính đến hết ngày until */
export async function writeSessions(g, cal, sessions, until, tz, now) {
  const base = `/calendars/${enc(cal)}/events`;
  const have = await pages(g, `${base}?singleEvents=true&maxResults=2500&timeMin=${enc(new Date(now - DAY).toISOString())}`);
  const mine = new Map(have.filter((e) => e.id.startsWith('l3s')).map((e) => [e.id, e]));
  const nowLocal = wall(now, tz);
  const started = (e) => !!e && (e.start.dateTime ? Date.parse(e.start.dateTime) <= now : true);
  const todo = [];
  const want = new Set();
  for (const x of sessions) {
    const id = eventId(x.d) + (/^b\d$/.test(x.p) ? x.p : '');
    want.add(id);
    const start = local(x.d, x.s);
    const end = local(x.d, x.s + x.m);
    const old = mine.get(id);
    if (start <= nowLocal || started(old)) continue; // buổi đã bắt đầu thì để yên
    const body = {
      summary: x.title,
      description: x.desc,
      start: { dateTime: start, timeZone: tz },
      end: { dateTime: end, timeZone: tz },
      status: 'confirmed',
    };
    const at = (t) => wall(Date.parse(t.dateTime), tz);
    if (old && old.summary === x.title && (old.description || '') === x.desc && at(old.start) === start && at(old.end) === end) continue;
    todo.push(async () => {
      if (old) return g(`${base}/${id}`, 'PATCH', body);
      try {
        return await g(base, 'POST', { id, ...body });
      } catch (e) {
        if (e.status !== 409) throw e; // id của buổi từng bị xóa: dựng lại
        return g(`${base}/${id}`, 'PATCH', body);
      }
    });
  }
  for (const [id, e] of mine) {
    const day = `${id.slice(3, 7)}-${id.slice(7, 9)}-${id.slice(9, 11)}`;
    if (want.has(id) || started(e) || day > until) continue;
    todo.push(() =>
      g(`${base}/${id}`, 'DELETE').catch((x) => {
        if (x.status !== 404 && x.status !== 410) throw x;
      }),
    );
  }
  for (let i = 0; i < todo.length; i += 4) await Promise.all(todo.slice(i, i + 4).map((t) => t()));
  return todo.length;
}

export async function readEvents(g, cals, now) {
  const range = `singleEvents=true&maxResults=2500&timeMin=${enc(new Date(now - 7 * DAY).toISOString())}&timeMax=${enc(new Date(now + 400 * DAY).toISOString())}`;
  const lists = await Promise.all(cals.map((c) => pages(g, `/calendars/${enc(c.id)}/events?${range}`)));
  const raw = lists.flatMap((items, i) =>
    items
      .filter((e) => e.status !== 'cancelled' && e.eventType !== 'workingLocation')
      .filter((e) => !(e.attendees || []).some((a) => a.self && a.responseStatus === 'declined'))
      .map((e) => ({
        id: e.id,
        summary: e.summary || '',
        start: e.start,
        end: e.end,
        cal: cals[i].n,
        cid: cals[i].id,
        ...(cals[i].rw && { rw: 1 }),
        ...(e.transparency && { transparency: e.transparency }),
        ...(e.description && { description: e.description.slice(0, 8000) }),
        ...(e.location && { location: e.location.slice(0, 300) }),
        ...((e.creator?.displayName || e.creator?.email) && { by: e.creator.displayName || e.creator.email }),
        ...((COLORS[e.colorId - 1] || cals[i].color) && { color: COLORS[e.colorId - 1] || cals[i].color }),
        ...(e.htmlLink && { htmlLink: e.htmlLink }),
      })),
  );
  const key = (e) => (e.start.dateTime || e.start.date) + e.id;
  return raw.sort((a, b) => (key(a) < key(b) ? -1 : 1));
}

/* Người dùng sửa hay xóa một sự kiện ngay trong app. Chỉ nhận đúng các trường này; quyền do Google kiểm */
export async function editEvent(f, token, { cal, id, del, patch }, tz = 'Asia/Ho_Chi_Minh') {
  if (typeof cal !== 'string' || typeof id !== 'string' || !cal || !id) throw new Error('bad edit');
  const g = google(f, token),
    path = `/calendars/${enc(cal)}/events/${enc(id)}`;
  const write = async (method, body) => {
    try {
      return await g(path, method, body);
    } catch (e) {
      // chỉ có quyền đọc thì Google báo 404 khi ghi, dù sự kiện đọc được
      if (e.status !== 404) throw e;
      await g(path);
      throw new Error('insufficient authentication scopes');
    }
  };
  if (del) return write('DELETE');
  const body = {};
  for (const k of ['summary', 'description', 'location', 'transparency'])
    if (typeof patch?.[k] === 'string') body[k] = patch[k].slice(0, 8000);
  for (const k of ['start', 'end'])
    if (/^\d{4}-\d\d-\d\dT\d\d:\d\d:00$/.test(patch?.[k])) body[k] = { dateTime: patch[k], timeZone: tz };
  return write('PATCH', body);
}

/* Một lần đồng bộ: ghi buổi học (nếu app gửi kèm) rồi đọc mọi lịch khác */
export async function sync(f, token, { study, sessions, until, tz = 'Asia/Ho_Chi_Minh', now = Date.now() }) {
  const g = google(f, token);
  const list = await pages(g, '/users/me/calendarList?maxResults=250');
  let cal = list.find((c) => c.id === study) || list.find((c) => c.summary === STUDY && c.accessRole === 'owner');
  if (!cal) cal = await g('/calendars', 'POST', { summary: STUDY, timeZone: tz });
  const wrote = sessions ? await writeSessions(g, cal.id, sessions, until, tz, now) : 0;
  const cals = list
    .filter((c) => c.id !== cal.id && c.summary !== STUDY && c.accessRole !== 'freeBusyReader' && c.selected !== false)
    .map((c) => ({ id: c.id, n: c.summaryOverride || c.summary, color: c.backgroundColor, rw: c.accessRole === 'owner' || c.accessRole === 'writer' }));
  const raw = await readEvents(g, cals, now);
  /* màu người dùng thấy trên Google: màu gán cho sự kiện, không có thì màu của lịch */
  const next = await g(`/calendars/${enc(cal.id)}/events?singleEvents=true&orderBy=startTime&maxResults=1&timeMin=${enc(new Date(now).toISOString())}`);
  const color = COLORS[next.items?.[0]?.colorId - 1] || cal.backgroundColor || '';
  return { study: cal.id, color, wrote, cals: cals.map((c) => ({ id: c.n, n: c.n })), raw };
}
