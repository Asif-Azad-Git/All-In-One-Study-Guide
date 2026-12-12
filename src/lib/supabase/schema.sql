-- All-in-One Study Guide — Role 3: `notes` table + Storage (Supabase SQL Editor)
-- Run once. RLS is ON with NO anon/authenticated policies: direct table access
-- is denied by default; only the service-role key (API routes) can read/write.
-- That is what keeps `password_hash` and private `file_path` out of the client.

create extension if not exists pgcrypto;

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  slug text not null unique,
  department text not null,
  semester text not null,
  course_code text not null,
  course_title text not null,
  author text not null default 'Anonymous',
  content text not null default '',
  tags text[] not null default '{}',
  file_path text,              -- private Storage path, e.g. notes/<id>/file.pdf (never a public URL)
  file_name text not null,
  file_size_bytes bigint,
  file_size text not null default '—',
  file_type text not null check (file_type in ('pdf', 'text', 'drive')),
  drive_url text,
  is_protected boolean not null default false,
  password_hash text,          -- scrypt hash only; NULL when not protected
  upvotes integer not null default 0 check (upvotes >= 0),
  downloads integer not null default 0 check (downloads >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (file_path is not null or drive_url is not null),
  check (not is_protected or password_hash is not null)
);

-- Heavy-traffic indexes: the feed filters on these three columns together.
create index if not exists idx_notes_dept_sem_course
  on public.notes (department, semester, course_code);
create index if not exists idx_notes_created_at
  on public.notes (created_at desc);
create index if not exists idx_notes_course_code
  on public.notes (course_code);
-- Optional fuzzy title search (needs pg_trgm; uncomment if you enable it):
-- create extension if not exists pg_trgm;
-- create index if not exists idx_notes_title_trgm on public.notes using gin (title gin_trgm_ops);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists trg_notes_updated_at on public.notes;
create trigger trg_notes_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

create or replace function public.increment_downloads(note_id uuid)
returns void language sql security definer as $$
  update public.notes set downloads = downloads + 1 where id = note_id;
$$;

alter table public.notes enable row level security;
-- No policies are created on purpose: anon/authenticated get nothing.
-- The service-role key used by the API routes bypasses RLS.

-- ── Storage bucket `study-notes` (create in Dashboard > Storage, or via API) ──
-- Private bucket (Public = OFF), file size limit 10 MB,
-- allowed MIME types: application/pdf, text/plain, text/markdown.
-- No storage.objects policies for anon/authenticated: uploads and signed URLs
-- are issued only by the service-role key in the API routes.
-- If your project already has permissive storage policies, delete them:
--   drop policy if exists "public read" on storage.objects;
--   drop policy if exists "public upload" on storage.objects;
