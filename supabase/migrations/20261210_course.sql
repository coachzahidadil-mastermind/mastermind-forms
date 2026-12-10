-- 2026-12-10 · course reader: units, lessons, per-buyer progress, unit checks, completion
-- access is the library_grants row for the course's library item (same entitlement as files)

create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  subtitle text,
  program text,
  library_item_id uuid references library_items(id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists course_units (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  idx int not null,
  title text not null,
  summary text,
  is_active boolean not null default true,
  unique (course_id, idx)
);

create table if not exists course_lessons (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references course_units(id) on delete cascade,
  idx int not null,
  title text not null,
  body text not null,
  unique (unit_id, idx)
);

create table if not exists course_questions (
  id uuid primary key default gen_random_uuid(),
  unit_id uuid not null references course_units(id) on delete cascade,
  idx int not null,
  prompt text not null,
  options jsonb not null,
  answer int not null,
  note text,
  unique (unit_id, idx)
);

create table if not exists course_progress (
  order_id uuid not null references orders(id) on delete cascade,
  lesson_id uuid not null references course_lessons(id) on delete cascade,
  done_at timestamptz not null default now(),
  primary key (order_id, lesson_id)
);

create table if not exists course_passes (
  order_id uuid not null references orders(id) on delete cascade,
  unit_id uuid not null references course_units(id) on delete cascade,
  score int not null default 0,
  total int not null default 0,
  passed_at timestamptz not null default now(),
  primary key (order_id, unit_id)
);

alter table courses enable row level security;
alter table course_units enable row level security;
alter table course_lessons enable row level security;
alter table course_questions enable row level security;
alter table course_progress enable row level security;
alter table course_passes enable row level security;

do $$
declare t text;
begin
  foreach t in array array['courses','course_units','course_lessons','course_questions','course_progress','course_passes'] loop
    execute format('drop policy if exists %I on %I', t || '_coach_all', t);
    execute format('create policy %I on %I for all to authenticated using (is_coach()) with check (is_coach())', t || '_coach_all', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
    execute format('grant all on %I to service_role', t);
  end loop;
end $$;

-- a course is reachable by an order only through that order's grant on the course's library item
create or replace function order_has_course(p_order uuid, p_course uuid) returns boolean
language sql stable security definer set search_path=public as $$
  select exists (
    select 1 from courses c
    join library_grants g on g.item_id = c.library_item_id
    join orders o on o.id = g.order_id
    where c.id = p_course and o.id = p_order and o.status = 'confirmed'
  )
$$;
grant execute on function order_has_course(uuid, uuid) to service_role;
