-- 2026-12-10 · the final mastery test (unit nine) and the certificate that follows it
create table if not exists course_final_questions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references courses(id) on delete cascade,
  idx int not null,
  prompt text not null,
  answer_text text,
  must_pass boolean not null default false,
  unique (course_id, idx)
);
create table if not exists course_finals (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  matched int,
  of int,
  legal_ok boolean,
  passed boolean not null default false,
  passed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (order_id, course_id)
);
alter table course_final_questions enable row level security;
alter table course_finals enable row level security;
grant all on course_final_questions to service_role;
grant all on course_finals to service_role;
