-- 2026-12-11 · buying the workbook bundle grants the course the bundle belongs to.
-- A man who pays for the twenty workbooks opens the training from the same order,
-- with no second link to chase. Price unchanged: this adds what he receives.

-- 1. which order program opens which course
create table if not exists public.bundle_courses (
  program text primary key,
  course_item_id uuid not null references public.library_items(id) on delete cascade,
  created_at timestamptz not null default now()
);

insert into public.bundle_courses (program, course_item_id)
select 'حزمة المسوق الكاملة — الـ20 كراسة', c.id
from public.library_items c
where c.kind = 'course'
  and c.program = 'التسويق الشبكي: من الصفر إلى الاحتراف'
on conflict (program) do nothing;

-- 2. the grant follows the bundle order, at the moment it is confirmed
create or replace function public.tg_bundle_grants_course()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $fn$
begin
  if new.status = 'confirmed' and (tg_op = 'INSERT' or old.status is distinct from 'confirmed') then
    insert into public.library_grants (order_id, item_id, source)
    select new.id, bc.course_item_id, 'bundle'
    from public.bundle_courses bc
    where btrim(bc.program) = btrim(coalesce(new.program, ''))
    on conflict (order_id, item_id) do nothing;
  end if;
  return new;
end
$fn$;

drop trigger if exists bundle_grants_course on public.orders;
create trigger bundle_grants_course
after insert or update of status on public.orders
for each row execute function public.tg_bundle_grants_course();
