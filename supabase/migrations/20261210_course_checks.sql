-- 2026-12-10 · unit checks are written answers, revealed after the attempt
alter table course_questions add column if not exists answer_text text;
alter table course_questions alter column options drop not null;
alter table course_questions alter column answer drop not null;
alter table course_units add column if not exists meta text;

create table if not exists course_attempts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  unit_id uuid not null references course_units(id) on delete cascade,
  answers jsonb not null,
  matched int,
  of int,
  at timestamptz not null default now()
);
create index if not exists course_attempts_order_idx on course_attempts(order_id);

alter table course_passes add column if not exists matched int;
alter table course_passes add column if not exists of int;

alter table course_attempts enable row level security;
drop policy if exists course_attempts_coach_all on course_attempts;
create policy course_attempts_coach_all on course_attempts for all to authenticated
  using (is_coach()) with check (is_coach());
grant select, insert, update, delete on course_attempts to authenticated;
grant all on course_attempts to service_role;
