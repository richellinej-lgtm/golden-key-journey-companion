create or replace function public.complete_account_deletion(_request_id uuid, _delete_documents boolean)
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
begin
  if auth.uid() is null or not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only administrators can complete an account deletion.';
  end if;

  select * into req from public.account_deletion_requests where id = _request_id for update;
  if not found then
    raise exception 'Deletion request not found.';
  end if;
  if req.status = 'completed' then
    return jsonb_build_object('user_id', req.user_id, 'storage_paths', '[]'::jsonb, 'outcome', req.outcome, 'already', true);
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

  delete from public.experience_requests where user_id = req.user_id;

  if v_client is not null then
    select coalesce(array_agg(tc.trip_id), '{}') into v_sole
      from public.trip_clients tc
     where tc.client_id = v_client
       and not exists (select 1 from public.trip_clients o where o.trip_id = tc.trip_id and o.client_id <> v_client);

    if _delete_documents and cardinality(v_sole) > 0 then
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
         reason = null, client_id = null, outcome = v_outcome
   where id = _request_id;
  perform set_config('app.account_deletion', '', true);

  return jsonb_build_object('user_id', req.user_id, 'storage_paths', to_jsonb(v_paths), 'outcome', v_outcome, 'already', false);
end $$;