-- 20261226_people_doors.sql
-- ربط كل باب بالجدول الموحد public.people — بلا ما نلمسو أي دالة موجودة.
--
-- علاش trigger ماشي تعديل الدوال: الدوال ديال الأبواب (`collect_lead`، `create_order`، …)
-- كاينة فالقاعدة وواحدة منهم (`collect_lead`) ما كايناش فالريبو، فالنسخة اللي نكتب هنا
-- يمكن تغلب نسخة خدامة دابا. الـtrigger كيتسمى من بعد الإدخال فكل جدول، وكيغطي حتى
-- الأبواب اللي غادي يتزادو من بعد، بلا ما نبدلو منطق حتى دالة.
--
-- المصادر: founding_list→founding · coach_leads→(source ديال الصف: signup/assess) ·
--          orders→order · session_forms→session
-- ما كيتحذف حتى صف من الجداول القديمة.

-- 1) جدول صغير للأخطاء، باش أي خلل ف الربط يبان بدل ما يضيع فالصمت
create table if not exists public.people_link_errors (
  id         bigserial primary key,
  tbl        text not null,
  row_id     text,
  err        text,
  at         timestamptz not null default now()
);
alter table public.people_link_errors enable row level security;
-- بلا policies: القراية غير بالدوال الإدارية / service_role

-- 2) الدالة اللي كتقرا الصف وتعيّط people_touch
create or replace function public.people_from_door() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_email text;
  v_phone text;
  v_name  text;
  v_city  text;
  v_src   text;
  v_meta  jsonb;
  v_row   text;
begin
  begin
    if tg_table_name = 'founding_list' then
      v_email := new.email; v_phone := new.whatsapp; v_name := new.name; v_city := null;
      v_src  := 'founding';
      v_meta := jsonb_build_object('founding_id', new.id, 'page', new.source);
      v_row  := new.id::text;

    elsif tg_table_name = 'coach_leads' then
      v_email := new.email; v_phone := new.phone; v_name := new.full_name; v_city := new.city;
      -- الصف كيقول منين جا (signup / assess / …): كنحترمو، وإلا 'signup'
      v_src  := coalesce(nullif(btrim(coalesce(new.source, '')), ''), 'signup');
      v_meta := jsonb_build_object('lead_id', new.id, 'program', new.program, 'ref', new.ref);
      v_row  := new.id::text;

    elsif tg_table_name = 'orders' then
      v_email := new.email; v_phone := new.phone; v_name := new.client_name; v_city := new.city;
      v_src  := 'order';
      v_meta := jsonb_build_object('order_no', new.order_no, 'program', new.program);
      v_row  := new.order_no::text;

    elsif tg_table_name = 'session_forms' then
      v_email := null; v_phone := new.phone; v_name := new.name; v_city := null;
      v_src  := 'session';
      v_meta := jsonb_build_object('session_form_id', new.id, 'program', new.program, 'door', new.door);
      v_row  := new.id::text;

    else
      return new;
    end if;

    -- رقم وهمي ما كيتصيفطش كرقم: كيتصيفط null
    if v_phone is not null and public.is_placeholder_phone(v_phone) then
      v_phone := null;
    end if;

    perform public.people_touch(v_email, v_phone, v_name, v_city, v_src, v_meta);

  exception when others then
    -- ما كنسدّوش الباب على الزبون: الخطأ كيتسجل، والإدخال كيدوز عادي
    begin
      insert into public.people_link_errors (tbl, row_id, err)
      values (tg_table_name, v_row, left(sqlerrm, 300));
    exception when others then null;
    end;
  end;
  return new;
end $$;

-- 3) الأربع أبواب
drop trigger if exists people_from_door on public.founding_list;
create trigger people_from_door after insert on public.founding_list
  for each row execute function public.people_from_door();

drop trigger if exists people_from_door on public.coach_leads;
create trigger people_from_door after insert on public.coach_leads
  for each row execute function public.people_from_door();

drop trigger if exists people_from_door on public.orders;
create trigger people_from_door after insert on public.orders
  for each row execute function public.people_from_door();

drop trigger if exists people_from_door on public.session_forms;
create trigger people_from_door after insert on public.session_forms
  for each row execute function public.people_from_door();

-- 4) الصفوف اللي دخلو قبل الـtrigger (الـ38 واللي زادو من ديك الساعة):
--    إعادة تشغيل نفس المنطق مرة وحدة، بلا تكرار (people_touch كيتلقى بالإيميل/التيليفون)
do $$
declare r record;
begin
  for r in select id, email, whatsapp, name, source from public.founding_list loop
    begin
      perform public.people_touch(r.email,
        case when r.whatsapp is not null and public.is_placeholder_phone(r.whatsapp) then null else r.whatsapp end,
        r.name, null, 'founding', jsonb_build_object('founding_id', r.id, 'page', r.source));
    exception when others then null; end;
  end loop;

  for r in select id, email, phone, full_name, city, source, program, ref from public.coach_leads loop
    begin
      perform public.people_touch(r.email,
        case when r.phone is not null and public.is_placeholder_phone(r.phone) then null else r.phone end,
        r.full_name, r.city, coalesce(nullif(btrim(coalesce(r.source, '')), ''), 'signup'),
        jsonb_build_object('lead_id', r.id, 'program', r.program, 'ref', r.ref));
    exception when others then null; end;
  end loop;

  for r in select id, order_no, email, phone, client_name, city, program from public.orders loop
    begin
      perform public.people_touch(r.email,
        case when r.phone is not null and public.is_placeholder_phone(r.phone) then null else r.phone end,
        r.client_name, r.city, 'order',
        jsonb_build_object('order_no', r.order_no, 'program', r.program));
    exception when others then null; end;
  end loop;

  for r in select id, phone, name, program, door from public.session_forms loop
    begin
      perform public.people_touch(null,
        case when r.phone is not null and public.is_placeholder_phone(r.phone) then null else r.phone end,
        r.name, null, 'session',
        jsonb_build_object('session_form_id', r.id, 'program', r.program, 'door', r.door));
    exception when others then null; end;
  end loop;
end $$;
