-- Funnel contacts: the contact database the funnel builds.
-- One row per person (by normalized phone), one row per step in contact_events.
-- Writes go only through public.funnel_lead(); the tables are not readable by anon.
-- Idempotent, safe to re-run.

create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  name text,
  phone text not null unique,
  email text,
  source text,
  campaign text,
  ref_code text,
  status text not null default 'new',
  score int,
  band text,
  path text,
  answers jsonb,
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  booked_order_no text,
  meta jsonb
);

create index if not exists contacts_status_idx on public.contacts (status, last_seen desc);
create index if not exists contacts_source_idx on public.contacts (source, first_seen desc);
create index if not exists contacts_ref_idx on public.contacts (ref_code) where ref_code is not null;

create table if not exists public.contact_events (
  id bigserial primary key,
  contact_id uuid not null references public.contacts(id) on delete cascade,
  type text not null,
  detail jsonb,
  created_at timestamptz not null default now()
);

create index if not exists contact_events_contact_idx on public.contact_events (contact_id, created_at desc);
create index if not exists contact_events_type_idx on public.contact_events (type, created_at desc);

-- Moroccan numbers typed as 06xxxxxxxx / 07xxxxxxxx become 2126xxxxxxxx / 2127xxxxxxxx,
-- so one person is one row whatever they type.
create or replace function public.mm_phone(p text)
returns text language sql immutable as $$
  select case
    when p is null or regexp_replace(p, '\D', '', 'g') = '' then null
    when length(regexp_replace(p, '\D', '', 'g')) = 10
         and left(regexp_replace(p, '\D', '', 'g'), 1) = '0'
      then '212' || substr(regexp_replace(p, '\D', '', 'g'), 2)
    when length(regexp_replace(p, '\D', '', 'g')) = 9
         and left(regexp_replace(p, '\D', '', 'g'), 1) in ('6', '7')
      then '212' || regexp_replace(p, '\D', '', 'g')
    else regexp_replace(p, '\D', '', 'g')
  end
$$;

create or replace function public.funnel_lead(
  p_name text, p_phone text, p_email text, p_source text, p_campaign text, p_ref text,
  p_score int, p_band text, p_path text, p_answers jsonb,
  p_event text default 'assessed', p_detail jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare
  v_phone text; v_id uuid; v_status text; v_recent int;
begin
  v_phone := public.mm_phone(p_phone);
  if v_phone is null or length(v_phone) < 8 then
    raise exception 'invalid input';
  end if;

  -- One contact per phone. First source wins; the latest result wins.
  insert into public.contacts as c
    (name, phone, email, source, campaign, ref_code, status, score, band, path, answers)
  values
    (nullif(trim(coalesce(p_name, '')), ''), v_phone,
     nullif(trim(coalesce(p_email, '')), ''),
     nullif(trim(coalesce(p_source, '')), ''), nullif(trim(coalesce(p_campaign, '')), ''),
     nullif(trim(coalesce(p_ref, '')), ''),
     case when p_event = 'booked' then 'booked' else 'assessed' end,
     p_score, nullif(trim(coalesce(p_band, '')), ''), nullif(trim(coalesce(p_path, '')), ''),
     p_answers)
  on conflict (phone) do update set
    name = coalesce(excluded.name, c.name),
    email = coalesce(excluded.email, c.email),
    source = coalesce(c.source, excluded.source),
    campaign = coalesce(c.campaign, excluded.campaign),
    ref_code = coalesce(c.ref_code, excluded.ref_code),
    status = case
               when c.status in ('booked', 'customer') then c.status
               when excluded.status = 'booked' then 'booked'
               else 'assessed' end,
    score = coalesce(excluded.score, c.score),
    band = coalesce(excluded.band, c.band),
    path = coalesce(excluded.path, c.path),
    answers = coalesce(excluded.answers, c.answers),
    booked_order_no = case when excluded.status = 'booked'
                           then coalesce((p_detail ->> 'order_no'), c.booked_order_no)
                           else c.booked_order_no end,
    last_seen = now()
  returning c.id, c.status into v_id, v_status;

  -- Keep the event log from being flooded by one number.
  select count(*) into v_recent
    from public.contact_events e
   where e.contact_id = v_id and e.created_at > now() - interval '1 hour';
  if v_recent < 40 then
    insert into public.contact_events (contact_id, type, detail)
    values (v_id, coalesce(nullif(trim(coalesce(p_event, '')), ''), 'assessed'), p_detail);
  end if;

  return jsonb_build_object('ok', true, 'id', v_id, 'status', v_status);
end;
$fn$;

grant execute on function public.funnel_lead(text, text, text, text, text, text, int, text, text, jsonb, text, jsonb) to anon, authenticated;

alter table public.contacts enable row level security;
alter table public.contact_events enable row level security;
-- No policies on purpose: the tables are reachable only through the function above
-- (and through the service role, which the CSV export uses).

-- A readable export for the coach: one line per contact, with its event count and last step.
create or replace view public.contacts_export as
select
  c.phone,
  c.name,
  c.email,
  c.source,
  c.campaign,
  c.ref_code,
  c.status,
  c.score,
  c.band,
  c.path,
  c.booked_order_no,
  c.first_seen,
  c.last_seen,
  (select count(*) from public.contact_events e where e.contact_id = c.id) as events,
  (select e.type from public.contact_events e where e.contact_id = c.id order by e.created_at desc limit 1) as last_event
from public.contacts c;

revoke all on public.contacts_export from anon, authenticated;
