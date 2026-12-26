-- 1. Experience requests: client-created rows always start as 'new'
CREATE OR REPLACE FUNCTION public.experience_requests_force_new()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
begin
  if auth.uid() is not null
     and not exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin') then
    new.status := 'new';
  end if;
  return new;
end $$;
REVOKE EXECUTE ON FUNCTION public.experience_requests_force_new() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER experience_requests_force_new BEFORE INSERT ON public.experience_requests
  FOR EACH ROW EXECUTE FUNCTION public.experience_requests_force_new();

-- 2. Requests may only name an active experience
DROP POLICY "clients create own requests" ON public.experience_requests;
CREATE POLICY "clients create own requests" ON public.experience_requests FOR INSERT TO authenticated
WITH CHECK (
  user_id = (select auth.uid())
  AND (experience_id IS NULL OR EXISTS (SELECT 1 FROM public.experiences e WHERE e.id = experience_id AND e.active))
  AND (
    (trip_id IS NOT NULL AND public.can_view_trip(trip_id))
    OR (trip_id IS NULL AND EXISTS (SELECT 1 FROM public.clients c WHERE c.user_id = (select auth.uid()) AND c.access_enabled))
  )
);

-- 3. Role lookup limited to the caller's own account
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  select _user_id = (select auth.uid())
     and exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- 4. Account creation: no first-admin rule, deactivated clients are not linked
ALTER TABLE public.clients ADD COLUMN invited_by uuid;
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
begin
  update public.clients set user_id = new.id
   where lower(email) = lower(new.email) and user_id is null and access_enabled;
  if found then
    insert into public.user_roles(user_id, role) values (new.id, 'client') on conflict do nothing;
  end if;
  return new;
end $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- 5. Private refresh signal per account (added alongside trip_clients.synced_at)
CREATE TABLE public.client_sync (
  user_id uuid PRIMARY KEY,
  bumped_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.client_sync TO authenticated;
GRANT ALL ON public.client_sync TO service_role;
ALTER TABLE public.client_sync ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own refresh signal" ON public.client_sync FOR SELECT TO authenticated
  USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.bump_client_sync()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
declare ids uuid[] := '{}';
begin
  if tg_table_name = 'clients' then
    if tg_op <> 'INSERT' then ids := ids || old.user_id; end if;
    if tg_op <> 'DELETE' then ids := ids || new.user_id; end if;
  else
    if tg_op <> 'INSERT' then
      ids := ids || array(select c.user_id from public.clients c where c.id = old.client_id);
    end if;
    if tg_op <> 'DELETE' then
      ids := ids || array(select c.user_id from public.clients c where c.id = new.client_id);
    end if;
  end if;
  insert into public.client_sync(user_id, bumped_at)
  select distinct u, now() from unnest(ids) u where u is not null
  on conflict (user_id) do update set bumped_at = excluded.bumped_at;
  return null;
end $$;
REVOKE EXECUTE ON FUNCTION public.bump_client_sync() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trip_clients_bump_sync AFTER INSERT OR UPDATE OR DELETE ON public.trip_clients
  FOR EACH ROW EXECUTE FUNCTION public.bump_client_sync();
CREATE TRIGGER clients_bump_sync AFTER INSERT OR DELETE OR UPDATE OF user_id, access_enabled ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.bump_client_sync();

INSERT INTO public.client_sync(user_id)
SELECT DISTINCT user_id FROM public.clients WHERE user_id IS NOT NULL;

ALTER PUBLICATION supabase_realtime ADD TABLE public.client_sync;