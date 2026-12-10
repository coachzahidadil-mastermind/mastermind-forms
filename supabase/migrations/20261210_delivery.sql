-- 2026-12-10 · delivery: program files reach the buyer's own library link
-- applied to project eerwbqkdhujuehwrbbbg on 2026-12-10

-- 1. a library file belongs to a program (the order's program text)
alter table library_items add column if not exists program text;

-- 2. per-buyer entitlement: one row = this order may read this file
create table if not exists library_grants (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  item_id uuid not null references library_items(id) on delete cascade,
  source text not null default 'auto',
  created_at timestamptz not null default now(),
  unique (order_id, item_id)
);
create index if not exists library_grants_order_idx on library_grants(order_id);
create index if not exists library_grants_item_idx on library_grants(item_id);

alter table library_grants enable row level security;
drop policy if exists grants_coach_all on library_grants;
create policy grants_coach_all on library_grants for all to authenticated
  using (is_coach()) with check (is_coach());

grant select, insert, delete on library_grants to authenticated;
grant all on library_grants to service_role;
grant select on library_items to service_role;
grant select on orders to service_role;

-- 3. delivery stamps on the order
alter table orders add column if not exists delivered_at timestamptz;
alter table orders add column if not exists ready_notified_at timestamptz;

-- 4. confirming an order grants every active file mapped to its program
create or replace function tg_order_deliver() returns trigger
language plpgsql security definer set search_path=public as $$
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
  return new;
end $$;

drop trigger if exists order_deliver on orders;
create trigger order_deliver before update on orders
for each row execute function tg_order_deliver();

-- 5. a member's library holds only that member's own confirmed purchases
create or replace function my_library()
returns table (id uuid, title text, description text, kind text, file_path text, external_url text, created_at timestamptz)
language sql stable security definer set search_path=public as $$
  select li.id, li.title, li.description, li.kind, li.file_path, li.external_url, li.created_at
  from library_items li
  where li.is_active
    and exists (
      select 1
      from library_grants g
      join orders o on o.id = g.order_id
      join members m on m.user_id = auth.uid()
      where g.item_id = li.id
        and o.status = 'confirmed'
        and length(regexp_replace(coalesce(m.phone,''),'\D','','g')) >= 9
        and right(regexp_replace(o.phone,'\D','','g'),9) = right(regexp_replace(m.phone,'\D','','g'),9)
    )
  order by li.created_at desc
$$;
revoke all on function my_library() from public;
grant execute on function my_library() to authenticated;

-- 6. the storage layer obeys the same rule (was: any active member, any file)
create or replace function can_read_library_file(p_path text) returns boolean
language sql stable security definer set search_path=public as $$
  select is_coach() or exists (
    select 1
    from library_items li
    join library_grants g on g.item_id = li.id
    join orders o on o.id = g.order_id
    join members m on m.user_id = auth.uid()
    where li.file_path = p_path
      and li.is_active
      and o.status = 'confirmed'
      and length(regexp_replace(coalesce(m.phone,''),'\D','','g')) >= 9
      and right(regexp_replace(o.phone,'\D','','g'),9) = right(regexp_replace(m.phone,'\D','','g'),9)
  )
$$;

drop policy if exists library_read on storage.objects;
create policy library_read on storage.objects for select to authenticated
  using (bucket_id = 'library' and can_read_library_file(name));
