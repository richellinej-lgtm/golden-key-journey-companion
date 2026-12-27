CREATE OR REPLACE FUNCTION public.assignment_visible(_trip_id uuid, _client_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  select exists (
    select 1
    from public.clients c
    join public.trips t on t.id = _trip_id
    where c.id = _client_id
      and c.user_id = auth.uid()
      and c.access_enabled
      and t.status = 'published'
      and not t.is_template)
$$;

REVOKE EXECUTE ON FUNCTION public.assignment_visible(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assignment_visible(uuid, uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "clients view own assignments" ON public.trip_clients;
CREATE POLICY "clients view own assignments" ON public.trip_clients
  FOR SELECT TO authenticated
  USING (access_status <> 'revoked' AND public.assignment_visible(trip_id, client_id));