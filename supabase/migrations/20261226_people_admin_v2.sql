-- 20261226_people_admin_v2.sql
-- نسخة ثانية من دوال الإدارة: كتفصل بين الناس الحقيقيين والصفوف التجريبية.
-- العلامة كتجي من meta->>'is_test' = 'true' (كيعمرها الوكيل اللي عندو وصول).
-- العدد اللي كيبان لزهيد كيتحسب على الحقيقيين وحدهم، والتجارب كيبانو تحت بوحدهم.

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
           first_seen, last_seen,
           (coalesce(meta->>'is_test', 'false') = 'true') as is_test
      from public.people
     order by last_seen desc
     limit greatest(1, least(coalesce(p_limit, 500), 2000))
  ) t;
  return v;
end $$;
revoke all on function public.admin_people(int) from public;
grant execute on function public.admin_people(int) to authenticated;

-- العدد الحقيقي (بلا تجارب) + عدد التجارب، ف نداء واحد
create or replace function public.admin_people_counts()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.is_academy_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  select jsonb_build_object(
           'real',   count(*) filter (where coalesce(meta->>'is_test','false') <> 'true'),
           'tests',  count(*) filter (where coalesce(meta->>'is_test','false')  = 'true'),
           'total',  count(*)
         )
    into v
    from public.people;
  return v;
end $$;
revoke all on function public.admin_people_counts() from public;
grant execute on function public.admin_people_counts() to authenticated;

-- التوزيع حسب الباب، على الحقيقيين وحدهم
create or replace function public.admin_people_sources()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.is_academy_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('source', s, 'n', n) order by n desc), '[]'::jsonb) into v
  from (
    select source as s, count(*) as n
      from public.people
     where coalesce(meta->>'is_test','false') <> 'true'
     group by source
  ) x;
  return v;
end $$;
revoke all on function public.admin_people_sources() from public;
grant execute on function public.admin_people_sources() to authenticated;

-- people_count() بقات على المجموع (توافق للخلف) — العدد اللي كيبان دابا من admin_people_counts()
create or replace function public.people_count()
returns integer
language plpgsql stable security definer set search_path = public as $$
declare n integer;
begin
  if not public.is_academy_admin() then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  select count(*) into n from public.people where coalesce(meta->>'is_test','false') <> 'true';
  return coalesce(n, 0);
end $$;
revoke all on function public.people_count() from public;
grant execute on function public.people_count() to authenticated;
