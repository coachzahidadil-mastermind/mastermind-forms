-- MASTERMIND — ميثاق الزبون والتدريب: النسخة + سجل التوقيع. Staged, NOT applied.
-- A signed text is never rewritten: every acceptance stores the version and the sha256
-- of the exact words the client saw, so a later edit cannot change an old acceptance.

begin;

create table if not exists public.charter_versions (
  version      text primary key,
  body_ar      text not null,
  body_fr      text,   -- no French version exists for the short text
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

insert into public.charter_versions (version, body_ar, body_fr, sha256, is_active)
select '1.0', '1. مرافقة وتمارين على هدف واحد واضح، بلا وعود.
2. ماشي علاج طبي ولا تشخيص، وما كيبدلش الطبيب ولا الدوا.
3. ما كاينش ضمان على النتيجة: النتيجة كتعتمد عليك وعلى التمارين.
4. كتقدر تحبس، تسول، وترفض فأي وقت.
5. السرية مضمونة، وكتوقف غير فثلاث حالات: خطر على الحياة، واجب قانوني، ولا إذن مكتوب منك.
[ ] قريت ووافقت على ميثاق الزبون والتدريب. النسخة الموقعة كتبقى فملفي، ونسخة كتبقى معاك.', null, '96acaaa81987115e00de536c0aa3da438f0b826e2dac6004391852f089b20b7f', true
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
