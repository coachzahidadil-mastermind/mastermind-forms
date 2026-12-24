-- 20261224_session_forms.sql
-- «اختيار جلسات خاصة»: كل استمارة كتتسجل فملف الزبون.
-- answers jsonb بأقسام مسمّاة: contact, pack, situation, safety, consent
-- (كل استمارة عندها الأسئلة الخاصة ديالها داخل situation/safety، والقراية كتلقى بلاصتها).

create table if not exists public.session_forms (
  id                 uuid primary key default gen_random_uuid(),
  ref                text not null default '',          -- مرجع قصير من المتصفح
  program            text not null default '',          -- paradigm|zawaj|ruqiah|soutien|network|pro:<form>
  door               text not null default '',          -- منين دخل: speaking|relations:couple|self:approval|hard:loss|...
  name               text,
  phone              text,
  phone_norm         text,
  lang               text not null default 'ar',
  answers            jsonb not null default '{}'::jsonb,
  status             text not null default 'new',       -- new|read|scheduled|archived
  reading            text,
  reading_at         timestamptz,
  lead_id            uuid references public.coach_leads(id) on delete set null,   -- ربط بالليد بنفس الهاتف
  created_at         timestamptz not null default now()
);

create index if not exists session_forms_phone_norm_idx on public.session_forms (phone_norm);
create index if not exists session_forms_created_idx    on public.session_forms (created_at desc);
create index if not exists session_forms_program_idx    on public.session_forms (program);

alter table public.session_forms enable row level security;
-- بلا policies للعامة: الكتابة غير عبر الدالة، والقراية غير للكوتش (service_role/admin).

-- تطبيع الهاتف: 06XXXXXXXX / +2126XXXXXXXX / 002126... → 2126XXXXXXXX
create or replace function public.norm_phone(p text)
returns text language sql immutable as $$
  with d as (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as s)
  select case
           when s = '' then null
           when left(s, 2) = '00' then substr(s, 3)
           when left(s, 1) = '0'   then '212' || substr(s, 2)
           else s
         end
  from d
$$;

create or replace function public.submit_session_form(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := coalesce(payload->>'phone', '');
  v_norm  text := public.norm_phone(payload->>'phone');
  v_id    uuid;
  v_brid  uuid;
begin
  -- حماية قانونية (CNDP): ما كاينش صف بلا موافقة صريحة وبلا باب
  if coalesce(payload->>'consent', '') <> 'true' or coalesce(payload->>'door', '') = '' then
    return jsonb_build_object('ok', false, 'error', 'missing_consent');
  end if;

  -- حماية: حد أعلى للحجم (20KB) وحد للطلبات من نفس الهاتف
  if length(payload::text) > 20480 then
    return jsonb_build_object('ok', false, 'error', 'too_large');
  end if;
  if v_norm is not null and (
       select count(*) from public.session_forms
        where phone_norm = v_norm and created_at > now() - interval '1 minute'
     ) >= 3 then
    return jsonb_build_object('ok', false, 'error', 'rate_limited');
  end if;

  if v_norm is not null then
    select l.id into v_brid
      from public.coach_leads l
     where public.norm_phone(l.phone) = v_norm
     order by l.created_at desc
     limit 1;
  end if;

  insert into public.session_forms (ref, program, door, name, phone, phone_norm, lang, answers, lead_id)
  values (
    coalesce(payload->>'ref', ''),
    coalesce(payload->>'program', ''),
    left(coalesce(payload->>'door', ''), 60),
    nullif(payload->>'name', ''),
    nullif(v_phone, ''),
    v_norm,
    coalesce(payload->>'lang', 'ar'),
    coalesce(payload->'answers', '{}'::jsonb),
    v_brid
  )
  returning id into v_id;

  return jsonb_build_object('ok', true, 'id', v_id, 'linked_lead', v_brid is not null);
exception when others then
  -- الحفظ ما كيحبسش الزبون: كنرجعو الخطأ وخلاص
  return jsonb_build_object('ok', false, 'error', sqlerrm);
end;
$$;

revoke all on function public.submit_session_form(jsonb) from public;
grant execute on function public.submit_session_form(jsonb) to anon, authenticated;

-- من كيقدر يقرا: المالك والإدارة، بالبريد ديال الجلسة
create or replace function public.is_mm_owner()
returns boolean language sql stable as $$
  select coalesce(lower(auth.jwt() ->> 'email'), '') in
         ('coachzahidadil@gmail.com', 'admin@mastermindacademyglobal.com')
$$;

create or replace function public.admin_list_session_forms(p_limit int default 100)
returns setof public.session_forms
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_mm_owner() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'not_allowed';
  end if;
  return query
    select * from public.session_forms
     order by created_at desc
     limit least(coalesce(p_limit, 100), 300);
end;
$$;

grant execute on function public.admin_list_session_forms(int) to authenticated, service_role;

-- قراية الحالة: الكوتش كيسجل الملخص
create or replace function public.save_form_reading(p_id uuid, p_reading text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_mm_owner() and coalesce(auth.role(), '') <> 'service_role' then
    return jsonb_build_object('ok', false, 'error', 'not_allowed');
  end if;
  update public.session_forms
     set reading = p_reading, reading_at = now(),
         status = case when status = 'new' then 'read' else status end
   where id = p_id;
  return jsonb_build_object('ok', true);
end;
$$;

grant execute on function public.save_form_reading(uuid, text) to authenticated, service_role;
