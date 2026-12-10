-- Team pack for the course: one buyer leads a pack, seats filled by member name + email,
-- each member gets their own account, progress and private session.
-- Price and seat count live in app_settings only (readable by the app through get_offer()).

alter table public.app_settings add column if not exists course_price int not null default 490;
alter table public.app_settings add column if not exists course_price_after int not null default 690;
alter table public.app_settings add column if not exists pack_price int not null default 1999;
alter table public.app_settings add column if not exists pack_seats int not null default 7;

alter table public.orders add column if not exists kind text not null default 'single';
alter table public.orders add column if not exists parent_order_id uuid references public.orders(id) on delete cascade;
alter table public.orders add column if not exists seat_index int;
alter table public.orders add column if not exists seat_name text;
alter table public.orders add column if not exists seats_total int;
create index if not exists orders_parent_idx on public.orders(parent_order_id);

-- The app reads the offer numbers from here (one place, editable from the panel).
create or replace function public.get_offer()
returns jsonb
language sql
stable
security definer
set search_path to 'public'
as $fn$
  select jsonb_build_object(
    'single', coalesce(course_price, 490),
    'after',  coalesce(course_price_after, 690),
    'pack',   coalesce(pack_price, 1999),
    'seats',  coalesce(pack_seats, 7))
  from public.app_settings where id = 1;
$fn$;
grant execute on function public.get_offer() to anon, authenticated;

-- create_order gains the pack kind (default keeps every existing caller working)
drop function if exists public.create_order(text, text, text, text, text, boolean);
drop function if exists public.create_order(text, text, text, text, text, boolean, text);

create or replace function public.create_order(
  p_name text, p_phone text, p_city text, p_program text, p_callback text,
  p_free boolean default false, p_email text default null, p_kind text default 'single')
returns table(order_no text, access_token text)
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare v_no text; v_tok text; v_try int := 0; v_free boolean; v_mail text; v_kind text; v_seats int;
begin
  if p_name is null or char_length(trim(p_name)) < 2 or p_phone is null or char_length(trim(p_phone)) < 6
     or p_program is null or char_length(trim(p_program)) < 2 then
    raise exception 'invalid input';
  end if;
  v_mail := nullif(trim(coalesce(p_email, '')), '');
  if v_mail is not null and v_mail !~ '^[^@ ]+@[^@ ]+\.[^@ ]+$' then
    raise exception 'invalid input';
  end if;
  if (select count(*) from public.orders o where o.phone = trim(p_phone) and o.created_at > now() - interval '1 hour') >= 3 then
    raise exception 'rate_limited';
  end if;
  if v_mail is not null and (select count(*) from public.orders o where o.email = v_mail and o.created_at > now() - interval '1 hour') >= 3 then
    raise exception 'rate_limited';
  end if;
  if (select count(*) from public.orders o where o.created_at > now() - interval '1 hour') >= 100 then
    raise exception 'rate_limited';
  end if;
  v_free := coalesce(p_free, false)
            or trim(p_program) in ('جلسة اكتشاف مجانية', 'Séance découverte gratuite');
  v_kind := case when lower(trim(coalesce(p_kind, 'single'))) = 'pack' then 'pack' else 'single' end;
  v_seats := case when v_kind = 'pack' then coalesce((select pack_seats from public.app_settings where id = 1), 7) else null end;
  loop
    v_no := 'MM-' || to_char(now(), 'YYMMDD') || '-' || lpad(floor(random() * 10000)::int::text, 4, '0');
    begin
      insert into public.orders (order_no, client_name, phone, city, program, callback_time, status, email, kind, seats_total)
      values (v_no, trim(p_name), trim(p_phone), nullif(trim(p_city), ''), trim(p_program), nullif(trim(p_callback), ''),
              case when v_free then 'free_booked' else 'awaiting_transfer' end, v_mail, v_kind, v_seats)
      returning orders.access_token into v_tok;
      return query select v_no, v_tok;
      return;
    exception when unique_violation then
      v_try := v_try + 1;
      if v_try > 5 then raise; end if;
    end;
  end loop;
end;
$fn$;
grant execute on function public.create_order(text, text, text, text, text, boolean, text, text) to anon, authenticated;

-- A grant on a pack order reaches its seats, including seats added later.
create or replace function public.pack_grant_fanout()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $fn$
begin
  if exists (select 1 from public.orders where id = new.order_id and kind = 'pack') then
    insert into public.library_grants (order_id, item_id, source)
    select c.id, new.item_id, 'pack'
    from public.orders c
    where c.parent_order_id = new.order_id
    on conflict (order_id, item_id) do nothing;
  end if;
  return new;
end;
$fn$;

drop trigger if exists trg_pack_grant on public.library_grants;
create trigger trg_pack_grant after insert on public.library_grants
for each row execute function public.pack_grant_fanout();
