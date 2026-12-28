ALTER TABLE public.clients ADD COLUMN IF NOT EXISTS welcome_email_at timestamptz;
COMMENT ON COLUMN public.clients.welcome_email_at IS 'When the welcome email was handled (sent, or skipped on purpose). Written only by server code; NULL means not yet welcomed.';
UPDATE public.clients SET welcome_email_at = now() WHERE user_id IS NOT NULL AND welcome_email_at IS NULL;

ALTER TABLE public.trip_clients ADD COLUMN IF NOT EXISTS access_email_at timestamptz;
COMMENT ON COLUMN public.trip_clients.access_email_at IS 'When the journey-access email was handled for this traveller. Written only by the administrator email functions; NULL means not yet informed.';
UPDATE public.trip_clients tc
   SET access_email_at = now()
  FROM public.trips t, public.clients c
 WHERE t.id = tc.trip_id AND c.id = tc.client_id
   AND tc.access_email_at IS NULL
   AND c.user_id IS NOT NULL AND c.access_enabled
   AND t.status = 'published' AND NOT t.is_template
   AND (tc.access_status = 'granted'
        OR (tc.access_status = 'auto' AND public.deposit_met(tc.trip_id, tc.client_id)));

ALTER TABLE public.trips ADD COLUMN IF NOT EXISTS itinerary_notified_at timestamptz;
COMMENT ON COLUMN public.trips.itinerary_notified_at IS 'When travellers were last notified of an itinerary update. Written only by the administrator email functions.';