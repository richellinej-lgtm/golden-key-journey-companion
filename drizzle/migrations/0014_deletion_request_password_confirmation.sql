CREATE OR REPLACE FUNCTION public.account_deletion_requests_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null then
      if public.has_role(auth.uid(), 'admin') then
        raise exception 'Administrator accounts are removed by another administrator.';
      end if;
      -- The password must have been confirmed by the sign-in service within the last five minutes.
      if not exists (
        select 1
        from jsonb_array_elements(case when jsonb_typeof(auth.jwt() -> 'amr') = 'array' then auth.jwt() -> 'amr' else '[]'::jsonb end) a
        where a ->> 'method' = 'password'
          and (a ->> 'timestamp') ~ '^[0-9]{1,12}$'
          and to_timestamp((a ->> 'timestamp')::bigint) > now() - interval '5 minutes'
      ) then
        raise exception 'password_confirmation_required' using errcode = '42501', hint = 'Confirm the password with a password sign-in, then send the request within five minutes.';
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
end $function$;
