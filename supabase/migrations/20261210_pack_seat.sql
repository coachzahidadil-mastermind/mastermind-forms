-- One seat of a team pack: creates/reuses the member's buyer account, gives them their own
-- order (so reader, progress, final test and session all work per member), and copies the
-- pack's entitlement. Runs as owner because the edge function's role has no INSERT on orders.
create or replace function public.pack_add_seat(p_leader_buyer uuid, p_name text, p_email text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare
  v_pack orders; v_total int; v_used int; v_buyer uuid; v_seat orders; v_idx int; v_try int := 0;
begin
  select * into v_pack from orders
   where buyer_id = p_leader_buyer and kind = 'pack'
   order by created_at desc limit 1;
  if v_pack.id is null then return jsonb_build_object('error', 'no_pack'); end if;
  if v_pack.status <> 'confirmed' then return jsonb_build_object('error', 'not_confirmed'); end if;
  v_total := coalesce(v_pack.seats_total, (select pack_seats from app_settings where id = 1), 7);
  select count(*) into v_used from orders where parent_order_id = v_pack.id;
  if v_used >= v_total then
    return jsonb_build_object('error', 'full', 'seats_total', v_total, 'seats_used', v_used);
  end if;
  if p_name is null or char_length(trim(p_name)) < 2 then return jsonb_build_object('error', 'bad_name'); end if;
  if p_email is null or lower(trim(p_email)) !~ '^[^@ ]+@[^@ ]+\.[^@ ]+$' then
    return jsonb_build_object('error', 'bad_email');
  end if;

  select id into v_buyer from buyers where email = lower(trim(p_email));
  if v_buyer is null then
    insert into buyers (email, name, phone)
    values (lower(trim(p_email)), trim(p_name), v_pack.phone)
    returning id into v_buyer;
  end if;

  v_idx := v_used + 1;
  loop
    v_try := v_try + 1;
    begin
      insert into orders (order_no, access_token, client_name, phone, city, program, status,
                          agreed_amount, currency, delivered_at, email, buyer_id, kind,
                          parent_order_id, seat_index, seat_name)
      values (v_pack.order_no || '-' || v_idx,
              replace(gen_random_uuid()::text, '-', ''),
              trim(p_name), v_pack.phone, v_pack.city, v_pack.program, 'confirmed',
              0, coalesce(v_pack.currency, 'MAD'), now(), lower(trim(p_email)), v_buyer, 'seat',
              v_pack.id, v_idx, trim(p_name))
      returning * into v_seat;
      exit;
    exception when unique_violation then
      v_idx := v_idx + 1;
      if v_try > 5 then return jsonb_build_object('error', 'server'); end if;
    end;
  end loop;

  -- the member holds the same entitlement the pack holds
  insert into library_grants (order_id, item_id, source)
  select v_seat.id, g.item_id, 'pack' from library_grants g where g.order_id = v_pack.id
  on conflict (order_id, item_id) do nothing;

  if not exists (select 1 from library_grants where order_id = v_seat.id) then
    insert into library_grants (order_id, item_id, source)
    select v_seat.id, c.library_item_id, 'pack'
      from courses c where c.program = v_pack.program and c.is_active and c.library_item_id is not null
      limit 1
    on conflict (order_id, item_id) do nothing;
    insert into library_grants (order_id, item_id, source)
    select v_pack.id, c.library_item_id, 'pack'
      from courses c where c.program = v_pack.program and c.is_active and c.library_item_id is not null
      limit 1
    on conflict (order_id, item_id) do nothing;
  end if;

  return jsonb_build_object(
    'ok', true, 'order_no', v_seat.order_no, 'buyer_id', v_buyer,
    'email', lower(trim(p_email)), 'name', trim(p_name),
    'seats_total', v_total, 'seats_used', v_used + 1);
end;
$fn$;

revoke all on function public.pack_add_seat(uuid, text, text) from public;
grant execute on function public.pack_add_seat(uuid, text, text) to service_role;
