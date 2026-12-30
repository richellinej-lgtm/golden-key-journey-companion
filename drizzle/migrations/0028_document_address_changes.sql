CREATE TABLE public.document_address_changes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id uuid NOT NULL,
  document_id uuid,
  old_path text NOT NULL,
  new_path text NOT NULL,
  cause text NOT NULL CHECK (cause IN ('revoked', 'account_off', 'unpublished', 'payment_voided', 'retry', 'rollback')),
  outcome text NOT NULL CHECK (outcome IN ('moved', 'failed', 'needs_attention')),
  changed_by uuid NOT NULL DEFAULT auth.uid(),
  changed_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.document_address_changes TO authenticated;
GRANT ALL ON public.document_address_changes TO service_role;

ALTER TABLE public.document_address_changes ENABLE ROW LEVEL SECURITY;

CREATE INDEX document_address_changes_trip_idx ON public.document_address_changes (trip_id, changed_at DESC);

CREATE POLICY "admins read document address changes"
  ON public.document_address_changes FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));

CREATE POLICY "admins record document address changes"
  ON public.document_address_changes FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin')) AND changed_by = (SELECT auth.uid()));