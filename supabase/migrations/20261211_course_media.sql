-- 2026-12-11 · the course carries films: one per lesson, plus audio where only audio exists.
-- The files live in a private bucket; the reader only ever receives a signed link
-- valid for twelve hours, so a copied URL stops working. No row = the page shows a
-- marked placeholder; nothing pretends to play.

create table if not exists public.course_media (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  unit_id uuid references public.course_units(id) on delete cascade,
  lesson_id uuid references public.course_lessons(id) on delete cascade,
  kind text not null default 'video' check (kind in ('audio','video')),
  storage_path text not null,
  poster_path text,
  duration_seconds int,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  constraint course_media_scope check (unit_id is not null or lesson_id is not null)
);

-- one film per lesson, one recording per unit
create unique index if not exists course_media_lesson_kind on public.course_media (lesson_id, kind) where lesson_id is not null;
create unique index if not exists course_media_unit_kind on public.course_media (unit_id, kind) where lesson_id is null;

-- private bucket: no public URLs, signed links only
insert into storage.buckets (id, name, public)
values ('course-media', 'course-media', false)
on conflict (id) do nothing;

alter table public.course_media enable row level security;
