ALTER TABLE public.trips ADD COLUMN is_test boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.trips.is_test IS 'Fictional test journey: its invoices are left out of business totals. Never set on a genuine journey.';
UPDATE public.trips SET is_test = true WHERE id IN (
  'e0000000-0000-4000-8000-0000000000e1',
  'e0000000-0000-4000-8000-000000000001',
  'e0000000-0000-4000-8000-000000000002',
  'e0000000-0000-4000-8000-000000000003',
  '74f71a41-b939-4924-a9d7-d080efbc22eb');