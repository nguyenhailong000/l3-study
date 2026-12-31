import assert from 'node:assert/strict';
import test from 'node:test';
import { STUDY, accessToken, editEvent, eventId, sync } from '../supabase/functions/gcal/core.js';

const tz = 'Asia/Ho_Chi_Minh';
const now = Date.parse('2027-01-10T12:00:00+07:00');
const ev = (id, start, end, more) => ({ id, summary: id, start: { dateTime: start }, end: { dateTime: end }, ...more });

/* Google giả: ghi lại mọi lệnh ghi */
function fake(study = [], mine = []) {
  const writes = [];
  const json = (b, status = 200) => ({ ok: status < 300, status, json: async () => b });
  const f = async (url, o = {}) => {
    const u = decodeURIComponent(url);
    if ((o.method || 'GET') !== 'GET') {
      writes.push([o.method, u.split('/calendar/v3')[1], o.body && JSON.parse(o.body)]);
      return json({ id: 'new' });
    }
    if (u.includes('calendarList'))
      return json({
        items: [
          { id: 'me', summary: 'Uni', accessRole: 'owner' },
          { id: 'st', summary: STUDY, accessRole: 'owner' },
        ],
      });
    return json({ items: u.includes('/calendars/st/') ? study : mine });
  };
  return { f, writes };
}
const sess = (d, s = 1200, m = 60) => ({ d, s, m, title: 'Tự học CFA', desc: 'Đọc' });

test('thêm buổi mới, sửa buổi đổi giờ, xóa buổi không còn', async () => {
  const { f, writes } = fake([
    ev(eventId('2027-01-11'), '2027-01-11T19:00:00+07:00', '2027-01-11T20:00:00+07:00', { summary: 'Tự học CFA', description: 'Đọc' }),
    ev(eventId('2027-01-12'), '2027-01-12T20:00:00+07:00', '2027-01-12T21:00:00+07:00'),
    ev('tu-them-tay', '2027-01-12T08:00:00+07:00', '2027-01-12T09:00:00+07:00'),
  ]);
  await sync(f, 't', { sessions: [sess('2027-01-11'), sess('2027-01-13')], until: '2027-03-01', tz, now });
  assert.deepEqual(writes.map((w) => w[0]).sort(), ['DELETE', 'PATCH', 'POST']);
  assert.ok(writes.every((w) => !w[1].includes('tu-them-tay')));
  assert.equal(writes.find((w) => w[0] === 'POST')[2].start.dateTime, '2027-01-13T20:00:00');
});

test('không đổi gì thì không ghi', async () => {
  const { f, writes } = fake([
    ev(eventId('2027-01-11'), '2027-01-11T13:00:00Z', '2027-01-11T14:00:00Z', { summary: 'Tự học CFA', description: 'Đọc' }),
  ]);
  await sync(f, 't', { sessions: [sess('2027-01-11')], until: '2027-03-01', tz, now });
  assert.equal(writes.length, 0);
});

test('buổi đã bắt đầu hoặc đã qua thì để yên', async () => {
  const { f, writes } = fake([ev(eventId('2027-01-10'), '2027-01-10T11:00:00+07:00', '2027-01-10T13:00:00+07:00')]);
  await sync(f, 't', { sessions: [sess('2027-01-10', 1200)], until: '2027-03-01', tz, now });
  await sync(f, 't', { sessions: [], until: '2027-03-01', tz, now });
  assert.equal(writes.length, 0);
});

test('chỉ đọc (không gửi buổi học) thì không ghi; lịch CFA Study không tính là việc bận', async () => {
  const { f, writes } = fake(
    [ev(eventId('2027-01-11'), '2027-01-11T19:00:00+07:00', '2027-01-11T20:00:00+07:00')],
    [ev('a', '2027-01-11T08:00:00+07:00', '2027-01-11T09:00:00+07:00')],
  );
  const out = await sync(f, 't', { tz, now });
  assert.equal(writes.length, 0);
  assert.deepEqual(out.raw.map((e) => e.id), ['a']);
  assert.deepEqual(out.cals, [{ id: 'Uni', n: 'Uni' }]);
  const tim = fake([ev(eventId('2027-01-11'), '2027-01-11T19:00:00+07:00', '2027-01-11T20:00:00+07:00', { colorId: '3' })]);
  assert.equal((await sync(tim.f, 't', { tz, now })).color, '#8e24aa');
});

test('người dùng gỡ quyền thì trả về null', async () => {
  const f = async () => ({ ok: false, status: 400, json: async () => ({ error: 'invalid_grant' }) });
  assert.equal(await accessToken(f, 'i', 's', 'r'), null);
});

test('sửa sự kiện: chỉ gửi các trường cho phép, giờ đúng dạng', async () => {
  const sent = [];
  const f = async (url, o) => (sent.push([url, o.method, o.body && JSON.parse(o.body)]), Response.json({}));
  await editEvent(f, 't', { cal: 'a@b', id: 'e1', patch: { summary: 'x', attendees: [1], start: '2027-01-02T09:00:00', end: 'hỏng' } });
  await editEvent(f, 't', { cal: 'a@b', id: 'e1', del: 1 });
  assert.ok(sent[0][0].endsWith('/calendars/a%40b/events/e1'));
  assert.deepEqual(sent[0][2], { summary: 'x', start: { dateTime: '2027-01-02T09:00:00', timeZone: 'Asia/Ho_Chi_Minh' } });
  assert.equal(sent[1][1], 'DELETE');
  await assert.rejects(editEvent(f, 't', { cal: '', id: 'e1' }));
});

test('ghi bị 404 mà đọc được thì là thiếu quyền sửa', async () => {
  const f = async (url, o) =>
    o.method === 'GET' ? Response.json({}) : Response.json({ error: { message: 'Not Found' } }, { status: 404 });
  await assert.rejects(editEvent(f, 't', { cal: 'a', id: 'b', del: 1 }), /insufficient.*scope/);
});
