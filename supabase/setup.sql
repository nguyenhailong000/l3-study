-- Chạy một lần trên project Supabase. Mỗi người chỉ đọc và ghi được phần của chính mình.

create table if not exists public.progress (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  data json not null,
  rev integer not null default 1,
  content_at bigint not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.progress enable row level security;
revoke all on public.progress from anon;
grant select, insert, update on public.progress to authenticated;

create policy "own row: read" on public.progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "own row: add" on public.progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own row: change" on public.progress
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Bucket riêng tư cho file dữ liệu học, mỗi người một thư mục mang id của họ
insert into storage.buckets (id, name, public, file_size_limit)
values ('study', 'study', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

create policy "own folder: read" on storage.objects
  for select to authenticated
  using (bucket_id = 'study' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own folder: add" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'study' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own folder: replace" on storage.objects
  for update to authenticated
  using (bucket_id = 'study' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'study' and (storage.foldername(name))[1] = (select auth.uid())::text);
