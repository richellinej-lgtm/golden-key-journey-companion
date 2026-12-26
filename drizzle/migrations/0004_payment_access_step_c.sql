CREATE OR REPLACE FUNCTION public.can_view_trip(_trip_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select public.has_role(auth.uid(),'admin') or exists (
    select 1 from public.trip_clients tc
    join public.clients c on c.id = tc.client_id
    join public.trips t on t.id = tc.trip_id
    where tc.trip_id = _trip_id and c.user_id = auth.uid() and c.access_enabled
      and t.status = 'published' and not t.is_template
      and (tc.access_status = 'granted'
        or (tc.access_status = 'auto' and public.deposit_met(tc.trip_id, tc.client_id))))
$function$;

DROP POLICY "clients view payments" ON public.payments;
CREATE POLICY "clients view payments" ON public.payments FOR SELECT TO authenticated
  USING (public.can_view_trip(trip_id)
    AND (client_id IS NULL
      OR public.has_role((select auth.uid()), 'admin')
      OR client_id IN (select c.id from public.clients c where c.user_id = (select auth.uid()))));

ALTER PUBLICATION supabase_realtime ADD TABLE public.trips, public.itinerary_items, public.trip_documents, public.payments, public.trip_clients, public.clients;