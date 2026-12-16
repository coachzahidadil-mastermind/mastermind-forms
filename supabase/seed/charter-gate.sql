-- MASTERMIND — ميثاق الزبون والتدريب: النسخة + سجل التوقيع. Staged, NOT applied.
-- A signed text is never rewritten: every acceptance stores the version and the sha256
-- of the exact words the client saw, so a later edit cannot change an old acceptance.

begin;

create table if not exists public.charter_versions (
  version      text primary key,
  body_ar      text not null,
  body_fr      text,
  sha256       text not null,
  is_active    boolean not null default false,
  created_at   timestamptz not null default now()
);

create table if not exists public.charter_acceptances (
  id           uuid primary key default gen_random_uuid(),
  order_no     text,
  full_name    text,
  phone        text,
  version      text not null references public.charter_versions(version),
  sha256       text not null,
  accepted_at  timestamptz not null default now(),
  source       text not null default 'app_join' check (source in ('app_join','site_book','admin')),
  user_agent   text
);

create index if not exists charter_acceptances_order on public.charter_acceptances (order_no);
create index if not exists charter_acceptances_phone on public.charter_acceptances (phone);

alter table public.charter_versions enable row level security;
alter table public.charter_acceptances enable row level security;
-- nobody reads these with the anon key: the app writes through the function below,
-- the academy reads them with the service role.

insert into public.charter_versions (version, body_ar, sha256, is_active)
select '1.0', 'ميثاق الزبون والتدريب — النسخة 1.0

1. شنو كاين وشنو ماكاينش: هاد التدريب تعليم وتدريب: ماشي علاج نفسي، ماشي تشخيص طبي، ماشي استشارة قانونية ولا مالية مرخّصة، وما كيضمنش نتيجة محددة.
2. الالتزام: كتحضر الجلسات فالتوقيت المتفق عليه، وكتخبر قبل 24 ساعة على الأقل إلا ما قدرتيش؛ الجلسة اللي كتفوت بلا إشعار كتحتسب.
3. الحق فالتوقيف: عندك الحق توقف التدريب فأي وقت بطلب مكتوب. الاسترجاع كامل قبل الجلسة الأولى؛ المنتجات الرقمية ما كترجعش من بعد التسليم إلا إذا كان عيب فالملف.
4. السرية وحدودها: اللي كيتقال فالجلسة كيبقى بيناتنا، ما عدا خطر جدي على حياتك ولا حياة شي واحد آخر، ولا إلزام قانوني.
5. الإحالة: إلا كان الموضوع كيحتاج طبيب ولا معالج نفسي ولا محامي، كنحيلوك على مختص، وما كنكملوش فشي حاجة خارج نطاق التدريب.
6. البيانات: كنسجلو غير اللي خاصنا باش نتواصلو ونتبعو الملف؛ حقك فالوصول والتصحيح مكفول.', '6539161224ccd321ac66975d239b68c53236f62f01e517736c5710cfbe8aa052', true
where not exists (select 1 from public.charter_versions where version = '1.0');

-- the only way in: record one acceptance, always with the version the page showed
create or replace function public.charter_accept(
  p_order_no text, p_version text, p_sha text, p_full_name text, p_phone text, p_source text default 'app_join'
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_sha text;
begin
  select sha256 into v_sha from public.charter_versions where version = p_version and is_active;
  if v_sha is null then return jsonb_build_object('ok', false, 'error', 'unknown_version'); end if;
  if p_sha is distinct from v_sha then return jsonb_build_object('ok', false, 'error', 'text_changed'); end if;
  insert into public.charter_acceptances (order_no, full_name, phone, version, sha256, source)
  values (p_order_no, p_full_name, p_phone, p_version, v_sha, coalesce(p_source,'app_join'));
  return jsonb_build_object('ok', true, 'version', p_version, 'sha256', v_sha);
end $$;

revoke all on function public.charter_accept(text,text,text,text,text,text) from public;
grant execute on function public.charter_accept(text,text,text,text,text,text) to anon, authenticated, service_role;

select version, sha256, is_active from public.charter_versions;
commit;
