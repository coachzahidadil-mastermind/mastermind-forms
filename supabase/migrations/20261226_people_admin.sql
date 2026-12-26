-- 20261226_people_admin.sql
-- العدد واللائحة اللي كيبان لزهيد كيتحسبو من public.people (الجدول الموحد)،
-- ماشي من founding_list. القراية غير للإدارة (is_academy_admin) — people ما فيهاش
-- حتى قراية للعامة، فالعدد كيخرج من دالة security definer محمية.

create or replace function public.people_count()
returns integer
language plpgsql stable security definer set search_path = public as $$
declare n integer;
begin
  if not public.is_academy_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  select count(*) into n from public.people;
  return coalesce(n, 0);
end $$;
revoke all on function public.people_count() from public;
grant execute on function public.people_count() to authenticated;

-- اللائحة الموحدة: كل شخص مرة وحدة، مع المصدر الأول والأخير
create or replace function public.admin_people(p_limit int default 500)
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.is_academy_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(t order by t.last_seen desc), '[]'::jsonb) into v
  from (
    select id, email, phone_norm, full_name, city, source, source_last,
           first_seen, last_seen
      from public.people
     order by last_seen desc
     limit greatest(1, least(coalesce(p_limit, 500), 2000))
  ) t;
  return v;
end $$;
revoke all on function public.admin_people(int) from public;
grant execute on function public.admin_people(int) to authenticated;

-- عدد لكل باب: كيبان فالإدارة باش يتضح منين كيدخلو الناس
create or replace function public.admin_people_sources()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.is_academy_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('source', s, 'n', n) order by n desc), '[]'::jsonb) into v
  from (select source as s, count(*) as n from public.people group by source) x;
  return v;
end $$;
revoke all on function public.admin_people_sources() from public;
grant execute on function public.admin_people_sources() to authenticated;
