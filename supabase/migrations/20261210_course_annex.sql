-- 2026-12-10 · Annex A: reference reading inside the course, unscored
create table if not exists course_annexes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  idx int not null,
  title text not null,
  note text,
  body text not null,
  unique (course_id, idx)
);
alter table course_annexes enable row level security;
grant all on course_annexes to service_role;
revoke all on course_annexes from authenticated, anon;
