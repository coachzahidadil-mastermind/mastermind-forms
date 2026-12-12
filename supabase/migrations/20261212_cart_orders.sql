-- Cart orders: server-side pricing and a single order record per cart.
alter table public.orders add column if not exists items jsonb;

create table if not exists public.catalog_prices (
  id text primary key,
  name_ar text not null,
  price numeric not null check (price >= 0),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.catalog_prices enable row level security;

drop policy if exists catalog_prices_read on public.catalog_prices;
create policy catalog_prices_read on public.catalog_prices for select using (true);

drop policy if exists catalog_prices_coach_write on public.catalog_prices;
create policy catalog_prices_coach_write on public.catalog_prices for all to authenticated
  using (is_coach()) with check (is_coach());

create or replace function public.create_order(
  p_items jsonb,
  p_name text,
  p_phone text,
  p_email text default null,
  p_city text default null,
  p_payment text default 'bank'
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_lines jsonb := '[]'::jsonb;
  v_total numeric := 0;
  v_qty int;
  v_id text;
  v_price numeric;
  v_name text;
  v_program text;
  v_order_no text;
  v_token text;
  v_uuid uuid;
  v_status text;
  v_try int := 0;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty_cart';
  end if;
  if jsonb_array_length(p_items) > 20 then
    raise exception 'too_many_items';
  end if;
  if coalesce(btrim(p_name), '') = '' or length(btrim(p_name)) < 3 then
    raise exception 'name_required';
  end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 9 then
    raise exception 'phone_required';
  end if;
  if p_payment not in ('bank', 'card') then
    raise exception 'bad_payment';
  end if;

  for v_id, v_qty in
    select e->>'id', coalesce((e->>'qty')::int, 0) from jsonb_array_elements(p_items) e
  loop
    if v_qty < 1 or v_qty > 20 then
      raise exception 'bad_qty:%', v_id;
    end if;
    select price, name_ar into v_price, v_name
      from public.catalog_prices where id = v_id and active;
    if v_price is null then
      raise exception 'unknown_item:%', v_id;
    end if;
    v_total := v_total + v_price * v_qty;
    v_lines := v_lines || jsonb_build_object(
      'id', v_id, 'name', v_name, 'qty', v_qty, 'unit', v_price, 'line', v_price * v_qty);
  end loop;

  if v_total <= 0 then
    raise exception 'zero_total';
  end if;

  select string_agg((l->>'name') || ' ×' || (l->>'qty'), ' + ')
    into v_program from jsonb_array_elements(v_lines) l;
  v_program := left(v_program, 200);

  v_status := case when p_payment = 'card' then 'pending' else 'awaiting_transfer' end;

  loop
    v_try := v_try + 1;
    v_order_no := 'MM-' || to_char((now() at time zone 'Africa/Casablanca'), 'YYMMDD') || '-'
                  || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (select 1 from public.orders where order_no = v_order_no);
    if v_try > 5 then raise exception 'order_no_collision'; end if;
  end loop;

  insert into public.orders (
    order_no, client_name, phone, city, program, agreed_amount, currency, status,
    email, kind, payment_provider, items)
  values (
    v_order_no, btrim(p_name), btrim(p_phone), nullif(btrim(coalesce(p_city, '')), ''),
    v_program, v_total, 'MAD', v_status,
    nullif(btrim(coalesce(p_email, '')), ''), 'cart',
    case when p_payment = 'card' then 'youcan' else 'bank_transfer' end, v_lines)
  returning id, access_token into v_uuid, v_token;

  return jsonb_build_object(
    'order_id', v_uuid, 'order_no', v_order_no, 'access_token', v_token,
    'total', v_total, 'currency', 'MAD', 'items', v_lines,
    'payment', p_payment, 'status', v_status);
end $$;

revoke all on function public.create_order(jsonb, text, text, text, text, text) from public;
grant execute on function public.create_order(jsonb, text, text, text, text, text) to anon, authenticated;
