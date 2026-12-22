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
