alter table public.account_deletion_requests
  add column documents_kept_reason text,
  add column confirmation_sent_at timestamptz;

create or replace function public.account_deletion_requests_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      if public.has_role(auth.uid(), 'admin') then
        raise exception 'Administrator accounts are removed by another administrator.';
      end if;
      new.user_id := auth.uid();
    end if;
    new.status := 'pending';
    new.requested_at := now();
    new.handled_by := null;
    new.handled_at := null;
    new.admin_note := null;
    new.outcome := null;
    new.login_removed_at := null;
    new.documents_kept_reason := null;
    new.confirmation_sent_at := null;
    new.reason := nullif(left(btrim(coalesce(new.reason, '')), 1000), '');
    new.client_id := (select c.id from public.clients c where c.user_id = new.user_id);
    return new;
  end if;
  new.id := old.id;
  new.user_id := old.user_id;
  new.requested_at := old.requested_at;
  if coalesce(current_setting('app.account_deletion', true), '') <> '1' then
    new.client_id := old.client_id;
    new.outcome := old.outcome;
    new.documents_kept_reason := old.documents_kept_reason;
    if new.status is distinct from old.status then
      if old.status <> 'pending' or new.status not in ('declined', 'withdrawn') then
        raise exception 'This deletion request cannot be changed that way.';
      end if;
      new.handled_by := auth.uid();
      new.handled_at := now();
    else
      new.handled_by := old.handled_by;
      new.handled_at := old.handled_at;
    end if;
    if old.status <> 'completed' then
      new.login_removed_at := null;
      new.confirmation_sent_at := null;
    end if;
  end if;
  return new;
end $$;

drop function public.complete_account_deletion(uuid, boolean);

create function public.complete_account_deletion(_request_id uuid, _delete_documents boolean, _keep_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  req public.account_deletion_requests%rowtype;
  v_client uuid;
  v_paths text[] := '{}';
  v_sole uuid[] := '{}';
  v_outcome text;
  v_docs integer := 0;
  v_kept_reason text;
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only administrators can complete an account deletion.';
  end if;

  select * into req from public.account_deletion_requests where id = _request_id for update;
  if not found then
    raise exception 'Deletion request not found.';
  end if;
  if req.status = 'completed' then
    return jsonb_build_object('user_id', req.user_id, 'storage_paths', '[]'::jsonb, 'outcome', req.outcome, 'already', true, 'documents_kept', 0);
  end if;
  if req.status <> 'pending' then
    raise exception 'Only a pending request can be completed.';
  end if;
  if req.user_id = auth.uid() then
    raise exception 'You cannot complete the deletion of your own account.';
  end if;
  if exists (select 1 from public.user_roles r where r.user_id = req.user_id and r.role = 'admin') then
    raise exception 'Administrator accounts cannot be deleted this way.';
  end if;

  select c.id into v_client from public.clients c where c.user_id = req.user_id;

  if v_client is not null then
    select coalesce(array_agg(tc.trip_id), '{}') into v_sole
      from public.trip_clients tc
     where tc.client_id = v_client
       and not exists (select 1 from public.trip_clients o where o.trip_id = tc.trip_id and o.client_id <> v_client);
    select count(*) into v_docs from public.trip_documents d where d.trip_id = any(v_sole);
  end if;

  if not _delete_documents and v_docs > 0 then
    if _keep_reason is null or _keep_reason not in ('supplier_contract', 'dispute', 'legal') then
      raise exception 'Private documents can be kept only for a stated reason: a supplier contract, an open dispute or a legal requirement.';
    end if;
    v_kept_reason := _keep_reason;
  end if;

  delete from public.experience_requests where user_id = req.user_id;

  if v_client is not null then
    if _delete_documents and v_docs > 0 then
      with gone as (
        delete from public.trip_documents d where d.trip_id = any(v_sole) returning d.storage_path
      )
      select coalesce(array_agg(storage_path), '{}') into v_paths from gone;
    end if;

    delete from public.trip_clients where client_id = v_client;

    if exists (select 1 from public.payments p where p.client_id = v_client) then
      update public.clients
         set full_name = 'Deleted client ' || upper(substr(id::text, 1, 8)),
             email = 'deleted-' || id::text || '@deleted.invalid',
             phone = null, home_city = null, notes = null,
             user_id = null, access_enabled = false
       where id = v_client;
      v_outcome := 'anonymised';
    else
      delete from public.clients where id = v_client;
      v_outcome := 'removed';
    end if;
  else
    v_outcome := 'removed';
  end if;

  delete from public.client_sync where user_id = req.user_id;

  perform set_config('app.account_deletion', '1', true);
  update public.account_deletion_requests
     set reason = null, client_id = null
   where user_id = req.user_id and id <> _request_id;
  update public.account_deletion_requests
     set status = 'completed', handled_by = auth.uid(), handled_at = now(),
         reason = null, client_id = null, outcome = v_outcome,
         documents_kept_reason = v_kept_reason
   where id = _request_id;
  perform set_config('app.account_deletion', '', true);

  return jsonb_build_object('user_id', req.user_id, 'storage_paths', to_jsonb(v_paths), 'outcome', v_outcome, 'already', false,
                            'documents_kept', case when v_kept_reason is null then 0 else v_docs end);
end $$;

revoke all on function public.complete_account_deletion(uuid, boolean, text) from public, anon;
grant execute on function public.complete_account_deletion(uuid, boolean, text) to authenticated, service_role;