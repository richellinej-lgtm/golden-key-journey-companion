create type public.deletion_status as enum ('pending', 'withdrawn', 'declined', 'completed');

create table public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid(),
  client_id uuid,
  reason text,
  status public.deletion_status not null default 'pending',
  requested_at timestamptz not null default now(),
  handled_by uuid,
  handled_at timestamptz,
  admin_note text,
  outcome text,
  login_removed_at timestamptz
);

create index account_deletion_requests_user_idx on public.account_deletion_requests (user_id, requested_at desc);
create unique index account_deletion_requests_one_pending on public.account_deletion_requests (user_id) where status = 'pending';

grant select, insert, update on public.account_deletion_requests to authenticated;
grant all on public.account_deletion_requests to service_role;

alter table public.account_deletion_requests enable row level security;

create policy "own or admin reads deletion requests" on public.account_deletion_requests
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create policy "account requests own deletion" on public.account_deletion_requests
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "admins handle deletion requests" on public.account_deletion_requests
  for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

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
    end if;
  end if;
  return new;
end $$;

create trigger account_deletion_requests_guard
  before insert or update on public.account_deletion_requests
  for each row execute function public.account_deletion_requests_guard();

create or replace function public.withdraw_my_deletion_request()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare n integer;
begin
  if auth.uid() is null then
    return false;
  end if;
  perform set_config('app.account_deletion', '1', true);
  update public.account_deletion_requests
     set status = 'withdrawn', handled_by = auth.uid(), handled_at = now()
   where user_id = auth.uid() and status = 'pending';
  get diagnostics n = row_count;
  perform set_config('app.account_deletion', '', true);
  return n > 0;
end $$;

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
     set status = 'completed', handled_by = auth.uid(), handled_at = now(),
         reason = null, client_id = null, outcome = v_outcome
   where id = _request_id;
  perform set_config('app.account_deletion', '', true);

  return jsonb_build_object('user_id', req.user_id, 'storage_paths', to_jsonb(v_paths), 'outcome', v_outcome, 'already', false);
end $$;

revoke execute on function public.account_deletion_requests_guard() from public, anon, authenticated;
revoke execute on function public.withdraw_my_deletion_request() from public, anon;
revoke execute on function public.complete_account_deletion(uuid, boolean) from public, anon;
grant execute on function public.withdraw_my_deletion_request() to authenticated, service_role;
grant execute on function public.complete_account_deletion(uuid, boolean) to authenticated, service_role;