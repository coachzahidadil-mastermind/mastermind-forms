-- 2026-12-12 · the academy director may READ a client's private details and private reports
-- Owner decision: «نعم» 20:00 UTC, Dec 12 2026. Reads only. The review/write
-- function (rpc_review_private_report) is deliberately left unchanged: a status
-- change is not a read and was not part of what was approved.
--
-- No silent reads: every call still writes data_access_log (allowed or denied),
-- a director override is marked with purpose read_director / list_director, and
-- an override also writes an audit_log row naming the actor, the client and the
-- record. Both inserts run in the caller's transaction, so if a log write fails
-- the call raises and returns no data.

create or replace function private.p1_is_director() returns boolean
language sql stable security definer set search_path to ''
as $$
  select coalesce(private.p1_has_role('ACADEMY_DIRECTOR') or private.p1_has_role('SUPER_ADMIN'), false)
$$;
revoke all on function private.p1_is_director() from public;

create or replace function private.p1_log_director_read(p_client_id uuid, p_entity text, p_entity_id uuid)
returns void language sql security definer set search_path to ''
as $$
  insert into public.audit_log(actor_user_id, client_id, event_type, entity_type, entity_id, outcome, metadata)
  values (auth.uid(), p_client_id, 'director_private_read', p_entity, p_entity_id, 'success',
          jsonb_build_object('reason','director_read_override','approved','owner 2026-12-12'))
$$;
revoke all on function private.p1_log_director_read(uuid, text, uuid) from public;

create or replace function public.rpc_read_client_private_details(p_client_id uuid)
returns public.client_private_details
language plpgsql security definer set search_path to ''
as $fn$
declare v_row public.client_private_details; v_owner boolean; v_coach boolean; v_director boolean;
begin
  if auth.uid() is null then
    perform private.p1_log_access(p_client_id, 'client_private_details', 'read', 'denied');
    return null;
  end if;
  v_owner := private.p1_is_client_owner(p_client_id);
  v_coach := private.p1_is_assigned_coach(p_client_id);
  v_director := (not v_owner and not v_coach) and private.p1_is_director();
  if not (v_owner or v_coach or v_director) then
    perform private.p1_log_access(p_client_id, 'client_private_details', 'read', 'denied');
    return null;
  end if;
  select * into v_row from public.client_private_details where client_id = p_client_id;
  perform private.p1_log_access(p_client_id, 'client_private_details',
            case when v_director then 'read_director' else 'read' end, 'allowed');
  if v_director then
    perform private.p1_log_director_read(p_client_id, 'client_private_details', p_client_id);
  end if;
  return v_row;
end $fn$;

create or replace function public.rpc_list_private_reports(p_client_id uuid)
returns table(id uuid, report_status text, created_at timestamp with time zone)
language plpgsql security definer set search_path to ''
as $fn$
declare v_coach boolean; v_director boolean;
begin
  if auth.uid() is null then
    perform private.p1_log_access(p_client_id, 'private_insight_reports', 'list', 'denied');
    return;
  end if;
  v_coach := private.p1_is_assigned_coach(p_client_id);
  v_director := (not v_coach) and private.p1_is_director();
  if not (v_coach or v_director) then
    perform private.p1_log_access(p_client_id, 'private_insight_reports', 'list', 'denied');
    return;
  end if;
  perform private.p1_log_access(p_client_id, 'private_insight_reports',
            case when v_director then 'list_director' else 'list' end, 'allowed');
  if v_director then
    perform private.p1_log_director_read(p_client_id, 'private_insight_reports', null);
  end if;
  return query select r.id, r.report_status, r.created_at
    from public.private_insight_reports r
    where r.client_id = p_client_id order by r.created_at desc;
end $fn$;

create or replace function public.rpc_get_private_report(p_report_id uuid)
returns public.private_insight_reports
language plpgsql security definer set search_path to ''
as $fn$
declare v_row public.private_insight_reports; v_coach boolean; v_director boolean;
begin
  select * into v_row from public.private_insight_reports where id = p_report_id;
  if v_row.id is null or auth.uid() is null then
    perform private.p1_log_access(v_row.client_id, 'private_insight_reports', 'read', 'denied', p_report_id::text);
    return null;
  end if;
  v_coach := private.p1_is_assigned_coach(v_row.client_id);
  v_director := (not v_coach) and private.p1_is_director();
  if not (v_coach or v_director) then
    perform private.p1_log_access(v_row.client_id, 'private_insight_reports', 'read', 'denied', p_report_id::text);
    return null;
  end if;
  perform private.p1_log_access(v_row.client_id, 'private_insight_reports',
            case when v_director then 'read_director' else 'read' end, 'allowed', p_report_id::text);
  if v_director then
    perform private.p1_log_director_read(v_row.client_id, 'private_insight_reports', p_report_id);
  end if;
  return v_row;
end $fn$;
