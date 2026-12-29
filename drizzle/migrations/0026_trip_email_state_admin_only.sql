CREATE TABLE public.trip_email_state (
  trip_id uuid PRIMARY KEY REFERENCES public.trips(id) ON DELETE CASCADE,
  itinerary_notified_at timestamptz
);

COMMENT ON TABLE public.trip_email_state IS 'Administrator-only email timing per journey. Replaces trips.itinerary_notified_at, which clients can read with the rest of the journey.';

REVOKE ALL ON public.trip_email_state FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.trip_email_state TO authenticated;
GRANT ALL ON public.trip_email_state TO service_role;

ALTER TABLE public.trip_email_state ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins read trip email state" ON public.trip_email_state
  FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "admins add trip email state" ON public.trip_email_state
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "admins update trip email state" ON public.trip_email_state
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

INSERT INTO public.trip_email_state (trip_id, itinerary_notified_at)
SELECT id, itinerary_notified_at FROM public.trips WHERE itinerary_notified_at IS NOT NULL;