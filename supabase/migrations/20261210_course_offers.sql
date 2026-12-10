-- Per-course prices live on the course row: one place for every course, editable from the panel.
alter table public.courses add column if not exists price int;
alter table public.courses add column if not exists price_after int;

update public.courses
   set price = coalesce(price, (select course_price from public.app_settings where id = 1), 490),
       price_after = coalesce(price_after, (select course_price_after from public.app_settings where id = 1), 690)
 where price is null or price_after is null;

-- public read of the price of every active course, keyed by its program name
create or replace function public.course_offers()
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $fn$
  select coalesce(jsonb_object_agg(program, jsonb_build_object(
           'price', coalesce(price, 0), 'after', coalesce(price_after, 0))), '{}'::jsonb)
  from public.courses
  where is_active and program is not null;
$fn$;
grant execute on function public.course_offers() to anon, authenticated;
