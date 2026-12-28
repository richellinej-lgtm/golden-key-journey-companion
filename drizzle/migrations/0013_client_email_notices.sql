CREATE TABLE public.client_email_notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  outcome text NOT NULL,
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE,
  trip_id uuid REFERENCES public.trips(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  handled_at timestamptz,
  handled_by uuid
);
COMMENT ON TABLE public.client_email_notices IS 'Automated client emails that were not sent (test mode, blocked recipient, failure), for the administrator to follow up. Rows are written only by server code.';
CREATE INDEX client_email_notices_client_id_idx ON public.client_email_notices (client_id);
CREATE INDEX client_email_notices_trip_id_idx ON public.client_email_notices (trip_id);
CREATE INDEX client_email_notices_open_idx ON public.client_email_notices (created_at DESC) WHERE handled_at IS NULL;
GRANT SELECT, UPDATE ON public.client_email_notices TO authenticated;
GRANT ALL ON public.client_email_notices TO service_role;
ALTER TABLE public.client_email_notices ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins read email notices" ON public.client_email_notices FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
CREATE POLICY "admins mark email notices handled" ON public.client_email_notices FOR UPDATE TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')))
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')));