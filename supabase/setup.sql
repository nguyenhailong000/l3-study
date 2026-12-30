-- Chạy được nhiều lần trên project Supabase, không xóa dữ liệu.
-- Mỗi người chỉ đọc và ghi được tiến độ của chính mình.
-- Câu hỏi và note là của chủ app: chỉ chủ app ghi, chỉ chủ app và người được mời đọc.
-- Ai tự đăng ký mà không được mời thì không đọc và không ghi được gì.

create table if not exists public.progress (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data json not null,
  rev integer not null default 1,
  content_at bigint not null default 0, -- không dùng nữa, xem bảng content
  updated_at timestamptz not null default now()
);

-- Chủ app và bản dữ liệu học đang có. Thêm chủ app chỉ làm được ở đây, không làm được từ app.
create table if not exists public.content (
  host uuid primary key references auth.users (id) on delete cascade,
  at bigint not null default 0
);
-- Lần chạy đầu: tài khoản duy nhất đang có thành chủ app
insert into public.content (host, at)
select user_id, content_at from public.progress
where not exists (select 1 from public.content) and (select count(*) from public.progress) = 1;

create table if not exists public.invites (
  email text primary key check (email = lower(email) and email like '%_@_%' and length(email) < 255),
  host uuid not null default auth.uid() references public.content (host) on delete cascade,
  created_at timestamptz not null default now()
);

-- Người đang gọi được đọc dữ liệu của chủ nào. Không ai cả thì là null.
-- Chỉ tin địa chỉ mà Google đã xác nhận, vì tài khoản mật khẩu có thể khai email của người khác.
create schema if not exists private;
create or replace function private.host() returns uuid
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select c.host from public.content c where c.host = (select auth.uid())),
    (select i.host from public.invites i
       join auth.identities g on lower(g.identity_data ->> 'email') = i.email
      where g.user_id = (select auth.uid()) and g.provider = 'google'
        and (g.identity_data ->> 'email_verified')::boolean
      limit 1)
  )
$$;
revoke all on function private.host() from public;
grant usage on schema private to authenticated;
grant execute on function private.host() to authenticated;

alter table public.progress enable row level security;
alter table public.content enable row level security;
alter table public.invites enable row level security;
revoke all on public.progress, public.content, public.invites from anon, authenticated;
grant select, insert, update on public.progress to authenticated;
grant select, update (at) on public.content to authenticated;
grant select, insert (email), delete on public.invites to authenticated;

drop policy if exists "own row: read" on public.progress;
create policy "own row: read" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "own row: add" on public.progress;
create policy "own row: add" on public.progress
  for insert to authenticated
  with check ((select auth.uid()) = user_id and (select private.host()) is not null);
drop policy if exists "own row: change" on public.progress;
create policy "own row: change" on public.progress
  for update to authenticated
  using ((select auth.uid()) = user_id and (select private.host()) is not null)
  with check ((select auth.uid()) = user_id);

drop policy if exists "content: read" on public.content;
create policy "content: read" on public.content
  for select to authenticated using (host = (select private.host()));
drop policy if exists "content: host updates" on public.content;
create policy "content: host updates" on public.content
  for update to authenticated using (host = (select auth.uid())) with check (host = (select auth.uid()));

drop policy if exists "invites: host reads" on public.invites;
create policy "invites: host reads" on public.invites
  for select to authenticated using (host = (select auth.uid()));
drop policy if exists "invites: host adds" on public.invites;
create policy "invites: host adds" on public.invites
  for insert to authenticated
  with check (host = (select auth.uid()) and (select private.host()) = (select auth.uid()));
drop policy if exists "invites: host removes" on public.invites;
create policy "invites: host removes" on public.invites
  for delete to authenticated using (host = (select auth.uid()));

-- Bucket riêng tư cho file dữ liệu học, nằm trong thư mục mang id của chủ app
insert into storage.buckets (id, name, public, file_size_limit)
values ('study', 'study', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists "own folder: read" on storage.objects;
drop policy if exists "own folder: add" on storage.objects;
drop policy if exists "own folder: replace" on storage.objects;
drop policy if exists "study: read" on storage.objects;
create policy "study: read" on storage.objects
  for select to authenticated
  using (bucket_id = 'study' and (storage.foldername(name))[1] = (select private.host())::text);
drop policy if exists "study: host adds" on storage.objects;
create policy "study: host adds" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'study' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.host()) = (select auth.uid())
  );
drop policy if exists "study: host replaces" on storage.objects;
create policy "study: host replaces" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'study' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.host()) = (select auth.uid())
  )
  with check (bucket_id = 'study' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Lịch Google của từng người, hiện trong trang Lịch học. Mỗi người chỉ đọc được lịch của mình;
-- ghi chỉ làm được từ phía máy chủ, app không ghi.
create table if not exists public.calendar (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.calendar enable row level security;
revoke all on public.calendar from anon, authenticated;
grant select on public.calendar to authenticated;
drop policy if exists "calendar: own row" on public.calendar;
create policy "calendar: own row" on public.calendar
  for select to authenticated using ((select auth.uid()) = user_id);

-- Kết nối Google Calendar của từng người. Chứa mã làm mới của Google nên app không được đọc hay ghi:
-- bật RLS, không có quy tắc nào, chỉ hàm máy chủ gcal (service role) dùng được.
create table if not exists public.google_link (
  user_id uuid primary key references auth.users (id) on delete cascade,
  refresh_token text not null,
  study_cal text,
  updated_at timestamptz not null default now()
);
alter table public.google_link enable row level security;
revoke all on public.google_link from anon, authenticated;
grant select, insert, update, delete on public.google_link to service_role;
grant select, insert, update on public.calendar to service_role;
