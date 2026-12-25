-- Run this whole file once in Supabase: SQL Editor > New query > paste > Run.
-- It is safe to run again.

-- ---------- Tables ----------
create table if not exists public.pdfs (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  status      text not null default 'pending' check (status in ('pending', 'approved')),
  title       text not null check (char_length(btrim(title)) between 3 and 140),
  exam        text not null check (char_length(exam) between 1 and 40),
  kind        text not null check (char_length(kind) between 1 and 40),
  year        int  check (year between 1950 and 2100),
  description text check (char_length(description) <= 400),
  shared_by   text check (char_length(shared_by) <= 60),
  file_path   text unique,
  file_size   bigint check (file_size between 1 and 20971520),
  link_url    text check (link_url ~ '^https://' and char_length(link_url) <= 500),
  -- Each entry is either an uploaded file or a link, never both.
  constraint file_or_link check ((file_path is null) <> (link_url is null)),
  constraint path_matches_id check (file_path is null or file_path = id::text || '.pdf')
);
create index if not exists pdfs_status_created on public.pdfs (status, created_at desc);

create table if not exists public.reports (
  id         uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  pdf_id     uuid not null references public.pdfs (id) on delete cascade,
  reason     text not null check (char_length(btrim(reason)) between 3 and 500)
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

-- ---------- Helper functions ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

-- A file may be uploaded only for a submission that is waiting for review.
create or replace function public.can_upload_pdf(object_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.pdfs where file_path = object_name and status = 'pending'
  );
$$;

-- Stops spam from filling the free storage: at most 40 PDFs can wait at once.
create or replace function public.limit_pending() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.pdfs where status = 'pending') >= 40 then
    raise exception 'QUEUE_FULL';
  end if;
  return new;
end $$;
drop trigger if exists limit_pending on public.pdfs;
create trigger limit_pending before insert on public.pdfs
  for each row execute function public.limit_pending();

create or replace function public.limit_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.reports) >= 300 then
    raise exception 'QUEUE_FULL';
  end if;
  return new;
end $$;
drop trigger if exists limit_reports on public.reports;
create trigger limit_reports before insert on public.reports
  for each row execute function public.limit_reports();

-- ---------- Who can do what ----------
alter table public.pdfs    enable row level security;
alter table public.reports enable row level security;
alter table public.admins  enable row level security;  -- no policies: nobody can read or edit it from the website

revoke all on public.pdfs, public.reports, public.admins from anon, authenticated;
grant select on public.pdfs to anon, authenticated;
-- Visitors cannot set "status" or "created_at"; those columns are not granted.
grant insert (id, title, exam, kind, year, description, shared_by, file_path, file_size, link_url)
  on public.pdfs to anon, authenticated;
grant update (status, title, exam, kind, year, description), delete on public.pdfs to authenticated;
grant insert (pdf_id, reason) on public.reports to anon, authenticated;
grant select, delete on public.reports to authenticated;

revoke execute on function public.is_admin(), public.can_upload_pdf(text),
  public.limit_pending(), public.limit_reports() from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.can_upload_pdf(text) to anon, authenticated;

drop policy if exists "anyone reads approved" on public.pdfs;
create policy "anyone reads approved" on public.pdfs for select
  to anon, authenticated using (status = 'approved');
drop policy if exists "admin reads all" on public.pdfs;
create policy "admin reads all" on public.pdfs for select
  to authenticated using ((select public.is_admin()));
drop policy if exists "anyone submits" on public.pdfs;
create policy "anyone submits" on public.pdfs for insert
  to anon, authenticated with check (status = 'pending');
drop policy if exists "admin updates" on public.pdfs;
create policy "admin updates" on public.pdfs for update
  to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
drop policy if exists "admin deletes" on public.pdfs;
create policy "admin deletes" on public.pdfs for delete
  to authenticated using ((select public.is_admin()));

drop policy if exists "anyone reports" on public.reports;
create policy "anyone reports" on public.reports for insert
  to anon, authenticated with check (true);
drop policy if exists "admin reads reports" on public.reports;
create policy "admin reads reports" on public.reports for select
  to authenticated using ((select public.is_admin()));
drop policy if exists "admin deletes reports" on public.reports;
create policy "admin deletes reports" on public.reports for delete
  to authenticated using ((select public.is_admin()));

-- ---------- PDF storage: private, PDF only, 20 MB each ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pdfs', 'pdfs', false, 20971520, array['application/pdf'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "upload for own submission" on storage.objects;
create policy "upload for own submission" on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'pdfs' and public.can_upload_pdf(name));
drop policy if exists "open approved pdfs" on storage.objects;
create policy "open approved pdfs" on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'pdfs' and exists (
    select 1 from public.pdfs p where p.file_path = storage.objects.name and p.status = 'approved'));
drop policy if exists "admin opens all pdfs" on storage.objects;
create policy "admin opens all pdfs" on storage.objects for select
  to authenticated using (bucket_id = 'pdfs' and (select public.is_admin()));
drop policy if exists "admin deletes pdfs" on storage.objects;
create policy "admin deletes pdfs" on storage.objects for delete
  to authenticated using (bucket_id = 'pdfs' and (select public.is_admin()));
