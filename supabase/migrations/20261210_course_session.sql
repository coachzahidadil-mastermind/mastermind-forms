-- 2026-12-10 · the certificate waits for the private exam session with the coach
create table if not exists course_sessions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  requested_at timestamptz not null default now(),
  state text not null default 'requested' check (state in ('requested','passed','retry')),
  decided_at timestamptz,
  note text
);
create index if not exists course_sessions_order_idx on course_sessions(order_id, requested_at desc);

alter table course_sessions enable row level security;
grant all on course_sessions to service_role;
grant select, update on course_sessions to authenticated;
drop policy if exists sessions_coach_read on course_sessions;
create policy sessions_coach_read on course_sessions for select to authenticated using (is_coach());
drop policy if exists sessions_coach_write on course_sessions;
create policy sessions_coach_write on course_sessions for update to authenticated using (is_coach()) with check (is_coach());
