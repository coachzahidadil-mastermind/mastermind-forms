-- MASTERMIND — owner access: one revocable code, one owner order that opens every course.
-- The plaintext code is never stored: owner_codes.hash = sha256(code), 64 hex chars.
-- The code is 32 random bytes (2^256), so the hash cannot be turned back into a code.
-- Revoking one code kills its sessions too (owner_session checks the code as well).

begin;

create table if not exists public.owner_accounts (
  email       text primary key,
  name        text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.owner_codes (
  id           uuid primary key default gen_random_uuid(),
  label        text,
  hash         text not null unique,
  created_at   timestamptz not null default now(),
  created_by   text,
  revoked_at   timestamptz,
  last_used_at timestamptz,
  uses         int not null default 0
);

create table if not exists public.owner_sessions (
  id          uuid primary key default gen_random_uuid(),
  token_hash  text not null unique,
  code_id     uuid references public.owner_codes(id) on delete set null,
  email       text not null references public.owner_accounts(email),
  order_id    uuid references public.orders(id) on delete set null,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null,
  revoked_at  timestamptz,
  device      text,
  ip          text,
  user_agent  text
);

create table if not exists public.owner_redemptions (
  id         uuid primary key default gen_random_uuid(),
  code_id    uuid references public.owner_codes(id) on delete set null,
  at         timestamptz not null default now(),
  ok         boolean not null,
  reason     text,
  ip         text,
  device     text,
  user_agent text
);

create index if not exists owner_sessions_hash on public.owner_sessions (token_hash);
create index if not exists owner_redemptions_code on public.owner_redemptions (code_id);

alter table public.owner_accounts    enable row level security;
alter table public.owner_codes       enable row level security;
alter table public.owner_sessions    enable row level security;
alter table public.owner_redemptions enable row level security;
-- no policies: the anon key can read none of it. Only the two functions below touch these tables.

insert into public.owner_accounts (email, name)
select 'coachzahidadil@gmail.com', 'زهيد عادل'
where not exists (select 1 from public.owner_accounts where email = 'coachzahidadil@gmail.com');

-- the owner's own order: a real order with a confirmed status and a grant on every course,
-- so the existing gate opens all of them, including any course added later.
insert into public.orders (order_no, access_token, client_name, phone, program, status)
select 'OWNER-ZAHID', encode(extensions.gen_random_bytes(24),'hex'), 'زهيد عادل', '+212665112789', 'المالك', 'confirmed'
where not exists (select 1 from public.orders where order_no = 'OWNER-ZAHID');

insert into public.library_grants (order_id, item_id)
select o.id, i.id
from public.orders o, public.library_items i
where o.order_no = 'OWNER-ZAHID' and i.kind = 'course'
  and not exists (select 1 from public.library_grants g where g.order_id = o.id and g.item_id = i.id);

-- ---------- redeem a code on any device ----------
create or replace function public.owner_redeem(p_code text, p_device text default null, p_ua text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_hash text := encode(extensions.digest(trim(p_code), 'sha256'), 'hex');
  v_code public.owner_codes%rowtype;
  v_owner public.owner_accounts%rowtype;
  v_order public.orders%rowtype;
  v_token text := encode(gen_random_bytes(32), 'hex');
  v_ip text := coalesce(split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for',''), ',', 1), '');
begin
  select * into v_code from public.owner_codes where hash = v_hash;
  if not found then
    insert into public.owner_redemptions (ok, reason, ip, device, user_agent) values (false, 'unknown', nullif(v_ip,''), p_device, p_ua);
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;
  if v_code.revoked_at is not null then
    insert into public.owner_redemptions (code_id, ok, reason, ip, device, user_agent) values (v_code.id, false, 'revoked', nullif(v_ip,''), p_device, p_ua);
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;
  select * into v_owner from public.owner_accounts where is_active order by created_at limit 1;
  select * into v_order from public.orders where order_no = 'OWNER-ZAHID';
  if v_owner.email is null or v_order.id is null then
    insert into public.owner_redemptions (code_id, ok, reason, ip, device, user_agent) values (v_code.id, false, 'no_owner', nullif(v_ip,''), p_device, p_ua);
    return jsonb_build_object('ok', false, 'error', 'server');
  end if;
  insert into public.owner_sessions (token_hash, code_id, email, order_id, expires_at, device, ip, user_agent)
  values (encode(extensions.digest(v_token,'sha256'),'hex'), v_code.id, v_owner.email, v_order.id, now() + interval '90 days', p_device, nullif(v_ip,''), p_ua);
  update public.owner_codes set last_used_at = now(), uses = uses + 1 where id = v_code.id;
  insert into public.owner_redemptions (code_id, ok, ip, device, user_agent) values (v_code.id, true, nullif(v_ip,''), p_device, p_ua);
  return jsonb_build_object('ok', true, 'token', v_token, 'email', v_owner.email,
    'order_no', v_order.order_no, 'access_token', v_order.access_token,
    'expires_at', (now() + interval '90 days'));
end $$;

-- ---------- what a stored session still opens ----------
create or replace function public.owner_session(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare
  v_s public.owner_sessions%rowtype;
  v_code_revoked timestamptz;
  v_order public.orders%rowtype;
begin
  select * into v_s from public.owner_sessions where token_hash = encode(extensions.digest(trim(p_token),'sha256'),'hex');
  if not found then return jsonb_build_object('ok', false, 'error', 'invalid'); end if;
  select revoked_at into v_code_revoked from public.owner_codes where id = v_s.code_id;
  if v_s.revoked_at is not null or v_code_revoked is not null or v_s.expires_at < now() then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;
  select * into v_order from public.orders where id = v_s.order_id;
  return jsonb_build_object('ok', true, 'email', v_s.email, 'expires_at', v_s.expires_at,
    'order_no', v_order.order_no, 'access_token', v_order.access_token);
end $$;

revoke all on function public.owner_redeem(text,text,text) from public;
revoke all on function public.owner_session(text) from public;
grant execute on function public.owner_redeem(text,text,text) to anon, authenticated, service_role;
grant execute on function public.owner_session(text) to anon, authenticated, service_role;

commit;
