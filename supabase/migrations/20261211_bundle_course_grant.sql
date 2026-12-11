-- 2026-12-11 · buying the workbook bundle grants the course the bundle belongs to.
-- A man who pays for the twenty workbooks opens the training from the same order,
-- with no second link to chase. Price unchanged: this adds what he receives.

-- 1. an explicit map: which bundle opens which course
create table if not exists public.bundle_courses (
  bundle_item_id uuid not null references public.library_items(id) on delete cascade,
  course_item_id uuid not null references public.library_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (bundle_item_id, course_item_id)
);

-- 2. the bundle becomes a library item, so the order grants it like anything else
insert into public.library_items (title, description, kind, program, is_active)
select 'حزمة المسوق الكاملة — الـ20 كراسة',
       'عشرون كراسة تطبيقية تُسلَّم ملفات، ومعها تكوين التسويق الشبكي كاملاً داخل التطبيق.',
       'bundle',
       'حزمة المسوق الكاملة — الـ20 كراسة',
       true
where not exists (
  select 1 from public.library_items
  where kind = 'bundle' and program = 'حزمة المسوق الكاملة — الـ20 كراسة'
);

-- 3. bundle -> course
insert into public.bundle_courses (bundle_item_id, course_item_id)
select b.id, c.id
from public.library_items b
join public.library_items c
  on c.kind = 'course' and c.program = 'التسويق الشبكي: من الصفر إلى الاحتراف'
where b.kind = 'bundle' and b.program = 'حزمة المسوق الكاملة — الـ20 كراسة'
on conflict do nothing;

-- 4. the grant follows the bundle automatically
create or replace function public.tg_bundle_grants_course()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $fn$
begin
  insert into public.library_grants (order_id, item_id, source)
  select new.order_id, bc.course_item_id, 'bundle'
  from public.bundle_courses bc
  where bc.bundle_item_id = new.item_id
  on conflict (order_id, item_id) do nothing;
  return new;
end
$fn$;

drop trigger if exists bundle_grants_course on public.library_grants;
create trigger bundle_grants_course
after insert on public.library_grants
for each row execute function public.tg_bundle_grants_course();
