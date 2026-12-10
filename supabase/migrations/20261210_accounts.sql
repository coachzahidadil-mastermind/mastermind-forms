-- 2026-12-10 · one buyer account per email, on top of the per-order links
create table if not exists buyers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text,
  phone text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz
);

alter table orders add column if not exists buyer_id uuid references buyers(id) on delete set null;
create index if not exists orders_buyer_idx on orders(buyer_id);
create index if not exists orders_email_idx on orders(lower(email));

-- one-tap entry tokens; only a hash is stored
create table if not exists buyer_tokens (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references buyers(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists buyer_tokens_buyer_idx on buyer_tokens(buyer_id);

alter table buyers enable row level security;
alter table buyer_tokens enable row level security;
grant all on buyers to service_role;
grant all on buyer_tokens to service_role;
revoke all on buyers from authenticated, anon;
revoke all on buyer_tokens from authenticated, anon;

-- confirming an order now also gives it a buyer (when an email is known)
create or replace function tg_order_deliver() returns trigger
language plpgsql security definer set search_path=public as $$
declare b uuid;
begin
  if new.status = 'confirmed' and (old.status is distinct from 'confirmed') then
    insert into library_grants(order_id, item_id, source)
      select new.id, li.id, 'auto'
      from library_items li
      where li.is_active
        and li.program is not null
        and btrim(li.program) = btrim(new.program)
      on conflict do nothing;
    new.delivered_at := coalesce(new.delivered_at, now());
    new.ready_notified_at := null;
  end if;
  -- the buyer record follows the email whenever we have one
  if new.email is not null and btrim(new.email) <> '' then
    insert into buyers(email, name, phone)
      values (lower(btrim(new.email)), nullif(btrim(coalesce(new.client_name,'')),''), nullif(btrim(coalesce(new.phone,'')),''))
      on conflict (email) do update
        set name = coalesce(buyers.name, excluded.name),
            phone = coalesce(buyers.phone, excluded.phone)
      returning id into b;
    new.buyer_id := b;
  end if;
  return new;
end $$;

drop trigger if exists order_deliver on orders;
create trigger order_deliver before update on orders
for each row execute function tg_order_deliver();

-- a buyer's own view: their orders, never anyone else's
create or replace function my_buyer_orders(p_buyer uuid) returns setof orders
language sql stable security definer set search_path=public as $$
  select * from orders where buyer_id = p_buyer order by created_at desc
$$;
revoke all on function my_buyer_orders(uuid) from public, authenticated, anon;
grant execute on function my_buyer_orders(uuid) to service_role;

-- the coach reads buyers from the panel; nobody else does
grant select on buyers to authenticated;
drop policy if exists buyers_coach_read on buyers;
create policy buyers_coach_read on buyers for select to authenticated using (is_coach());

-- the coach also reads course passes and finals from the panel
grant select on course_passes, course_finals, course_progress to authenticated;
drop policy if exists passes_coach_read on course_passes;
create policy passes_coach_read on course_passes for select to authenticated using (is_coach());
drop policy if exists finals_coach_read on course_finals;
create policy finals_coach_read on course_finals for select to authenticated using (is_coach());
drop policy if exists progress_coach_read on course_progress;
create policy progress_coach_read on course_progress for select to authenticated using (is_coach());
