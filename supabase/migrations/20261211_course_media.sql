-- 2026-12-11 · one short recording per unit, in his voice, inside the course.
-- The file lives in a private bucket; the reader only ever receives a short-lived
-- signed link, so a copied URL stops working. No row = the unit shows an empty,
-- clearly marked slot; nothing pretends to play.

create table if not exists public.course_media (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  unit_id uuid not null references public.course_units(id) on delete cascade,
  storage_path text not null,
  duration_seconds int,
  kind text not null default 'audio' check (kind in ('audio','video')),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  unique (unit_id, kind)
);

-- private bucket: no public URLs, signed links only
insert into storage.buckets (id, name, public)
values ('course-audio', 'course-audio', false)
on conflict (id) do nothing;

-- only the service role reads it; the function signs links on demand
alter table public.course_media enable row level security;
