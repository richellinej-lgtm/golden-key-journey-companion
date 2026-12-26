ALTER TABLE public.trip_clients ADD COLUMN synced_at timestamptz NOT NULL DEFAULT now();

CREATE FUNCTION public.touch_trip_travellers() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
begin
  if tg_table_name = 'trips' then
    if new.status is distinct from old.status or new.is_template is distinct from old.is_template then
      update public.trip_clients set synced_at = now() where trip_id = new.id;
    end if;
  else
    if tg_op <> 'INSERT' then
      update public.trip_clients set synced_at = now() where trip_id = old.trip_id;
    end if;
    if tg_op <> 'DELETE' then
      update public.trip_clients set synced_at = now() where trip_id = new.trip_id;
    end if;
  end if;
  return null;
end $$;
REVOKE EXECUTE ON FUNCTION public.touch_trip_travellers() FROM public, anon, authenticated;

CREATE TRIGGER payments_touch_travellers AFTER INSERT OR UPDATE OR DELETE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.touch_trip_travellers();
CREATE TRIGGER trips_touch_travellers AFTER UPDATE ON public.trips
  FOR EACH ROW EXECUTE FUNCTION public.touch_trip_travellers();

DROP POLICY "clients create own requests" ON public.experience_requests;
CREATE POLICY "clients create own requests" ON public.experience_requests FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (
      (trip_id IS NOT NULL AND public.can_view_trip(trip_id))
      OR (trip_id IS NULL AND EXISTS (
        select 1 from public.clients c where c.user_id = (select auth.uid()) and c.access_enabled))
    )
  );