-- 2026-12-22 · proof of consent to the privacy notice at account creation
-- What CNDP asked for on F211: evidence that the person accepted the notice.
-- Stored: the moment (server clock), the notice version, the account it belongs to.
-- No IP, no user agent: the inventory stays exactly what was declared.

create table if not exists public.consent_log (
  id bigserial primary key,
  email text,
  user_id uuid,
  notice_version text not null,
  notice_url text,
  source text,
  consent_at timestamptz not null default now()
);
alter table public.consent_log enable row level security;
create index if not exists consent_log_email_idx on public.consent_log (lower(email));
create index if not exists consent_log_at_idx on public.consent_log (consent_at);

-- called by the app right after a successful signup (anon key, no session yet)
create or replace function public.log_consent(p_email text, p_version text, p_url text default null, p_source text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare uid uuid;
begin
  if p_version is null or length(p_version) > 40 then raise exception 'bad version'; end if;
  if p_email is null or length(p_email) > 200 or position('@' in p_email) = 0 then raise exception 'bad email'; end if;
  select u.id into uid from auth.users u where lower(u.email) = lower(trim(p_email)) limit 1;
  insert into public.consent_log (email, user_id, notice_version, notice_url, source)
  values (lower(trim(p_email)), uid, left(p_version,40), left(coalesce(p_url,''),300), left(coalesce(p_source,''),40));
end;
$$;
revoke all on function public.log_consent(text,text,text,text) from public;
grant execute on function public.log_consent(text,text,text,text) to anon, authenticated;
revoke all on sequence public.consent_log_id_seq from anon, authenticated;

-- and the other order: a consent written before the account exists gets linked at signup
create or replace function public.link_consent_to_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.consent_log set user_id = new.id
   where user_id is null and lower(email) = lower(new.email);
  return new;
end;
$$;
drop trigger if exists consent_link_user on auth.users;
create trigger consent_link_user after insert on auth.users
for each row execute function public.link_consent_to_user();

-- the detailed intake form (/app/join/) calls this; it was missing and the form failed silently
create or replace function public.booking_intake(
  p_token text default null, p_order_no text default null, p_full_name text default null,
  p_phone text default null, p_city text default null, p_program text default null,
  p_callback text default null, p_email text default null)
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_id uuid; v_name text; v_phone text;
begin
  v_name := btrim(coalesce(p_full_name,'')); v_phone := btrim(coalesce(p_phone,''));
  if length(v_name) < 2 or length(regexp_replace(v_phone,'\D','','g')) < 6 then
    return jsonb_build_object('ok', false, 'error', 'fields');
  end if;
  insert into public.coach_leads (source, full_name, phone, city, program, email, ref)
  values ('signup', left(v_name,120), left(v_phone,40), nullif(btrim(coalesce(p_city,'')),''),
          nullif(btrim(coalesce(p_program,'')),''), nullif(btrim(coalesce(p_email,'')),''),
          nullif(btrim(coalesce(p_order_no,'')),''))
  returning id into v_id;
  begin
    perform net.http_post(url := 'https://eerwbqkdhujuehwrbbbg.supabase.co/functions/v1/notify-coach',
      headers := '{"Content-Type":"application/json"}'::jsonb, body := jsonb_build_object('lead_id', v_id));
  exception when others then update public.coach_leads set notify_error = left(sqlerrm,200) where id = v_id;
  end;
  return jsonb_build_object('ok', true, 'id', v_id, 'order_no', p_order_no);
end $$;
revoke all on function public.booking_intake(text,text,text,text,text,text,text,text) from public;
grant execute on function public.booking_intake(text,text,text,text,text,text,text,text) to anon, authenticated;
