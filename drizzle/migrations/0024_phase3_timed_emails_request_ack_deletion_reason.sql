-- 1. The client's stated deletion reason is fixed once submitted.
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
    -- The reason is the client's own words: nobody edits it. It is only erased when the deletion is completed.
    new.reason := old.reason;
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

-- 2. Once-only record of the four scheduled journey emails.
CREATE TABLE public.timed_email_markers (
  trip_id uuid NOT NULL REFERENCES public.trips(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('pre7', 'pre1', 'arrival', 'review')),
  due_on date NOT NULL,
  claimed_at timestamptz NOT NULL DEFAULT now(),
  outcome text,
  PRIMARY KEY (trip_id, client_id, kind)
);
CREATE INDEX timed_email_markers_client_id_idx ON public.timed_email_markers (client_id);
GRANT SELECT ON public.timed_email_markers TO authenticated;
GRANT ALL ON public.timed_email_markers TO service_role;
ALTER TABLE public.timed_email_markers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read timed email markers" ON public.timed_email_markers FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

-- 3. Once-only acknowledgement of an experience request, whichever app sent it.
CREATE TABLE public.request_acknowledgements (
  request_id uuid PRIMARY KEY REFERENCES public.experience_requests(id) ON DELETE CASCADE,
  token uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  claimed_at timestamptz
);
GRANT ALL ON public.request_acknowledgements TO service_role;
ALTER TABLE public.request_acknowledgements ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.request_acknowledgements IS 'Server-only: no policy on purpose. Holds the one-time code the database sends to the website server for each new client request.';

CREATE EXTENSION IF NOT EXISTS pg_net;

CREATE OR REPLACE FUNCTION public.experience_requests_acknowledge()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_token uuid := gen_random_uuid();
  v_marked boolean := false;
begin
  -- Only a request a client sends for themselves is acknowledged.
  if auth.uid() is null or auth.uid() <> new.user_id or public.has_role(auth.uid(), 'admin') then
    return new;
  end if;
  begin
    insert into public.request_acknowledgements (request_id, token) values (new.id, v_token);
    v_marked := true;
  exception when others then
    raise warning 'request acknowledgement marker not written: %', sqlerrm;
  end;
  if v_marked then
    begin
      perform net.http_post(
        url := 'https://project--bde72190-29d3-4238-9bfc-6f3c04aa8de5.lovable.app/api/public/request-acknowledgement',
        body := jsonb_build_object('request_id', new.id, 'token', v_token),
        headers := jsonb_build_object('Content-Type', 'application/json', 'User-Agent', 'Mozilla/5.0 (compatible; GoldenKeyPrive-database)'),
        timeout_milliseconds := 8000
      );
    exception when others then
      raise warning 'request acknowledgement not notified: %', sqlerrm;
    end;
  end if;
  return new;
end $function$;
REVOKE ALL ON FUNCTION public.experience_requests_acknowledge() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER experience_requests_acknowledge AFTER INSERT ON public.experience_requests
  FOR EACH ROW EXECUTE FUNCTION public.experience_requests_acknowledge();