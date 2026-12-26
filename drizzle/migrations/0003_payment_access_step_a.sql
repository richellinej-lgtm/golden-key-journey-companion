ALTER TABLE public.clients ADD COLUMN access_enabled boolean NOT NULL DEFAULT true;

CREATE TYPE public.trip_access AS ENUM ('auto', 'granted', 'revoked');

ALTER TABLE public.trip_clients
  ADD COLUMN access_status public.trip_access NOT NULL DEFAULT 'auto',
  ADD COLUMN access_changed_by uuid,
  ADD COLUMN access_changed_at timestamptz;

UPDATE public.trip_clients SET access_status = 'granted', access_changed_at = now() WHERE access_status = 'auto';

CREATE INDEX IF NOT EXISTS trip_clients_client_id_idx ON public.trip_clients (client_id);

ALTER TABLE public.payments ADD COLUMN client_id uuid REFERENCES public.clients(id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS payments_client_id_idx ON public.payments (client_id);
CREATE INDEX IF NOT EXISTS payments_trip_id_idx ON public.payments (trip_id);

CREATE TABLE public.payment_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id uuid NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount > 0),
  received_on date NOT NULL DEFAULT current_date,
  reference text,
  note text,
  verified_by uuid DEFAULT auth.uid(),
  verified_at timestamptz NOT NULL DEFAULT now(),
  voided_at timestamptz,
  voided_by uuid
);
CREATE INDEX payment_receipts_payment_id_idx ON public.payment_receipts (payment_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payment_receipts TO authenticated;
GRANT ALL ON public.payment_receipts TO service_role;
ALTER TABLE public.payment_receipts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage receipts" ON public.payment_receipts FOR ALL TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

INSERT INTO public.payment_receipts (payment_id, amount, received_on, reference, note, verified_by)
SELECT id,
       CASE WHEN status = 'paid' THEN greatest(amount, amount_paid) ELSE amount_paid END,
       created_at::date, 'Opening balance', 'Carried over from the amount recorded before verified payments were introduced.', NULL
FROM public.payments
WHERE (CASE WHEN status = 'paid' THEN greatest(amount, amount_paid) ELSE amount_paid END) > 0;

CREATE FUNCTION public.payments_apply_receipts() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
declare v numeric;
begin
  select coalesce(sum(r.amount), 0) into v from public.payment_receipts r where r.payment_id = new.id and r.voided_at is null;
  new.amount_paid := v;
  new.status := (case
    when new.amount > 0 and v >= new.amount then 'paid'
    when v > 0 then 'partial'
    when new.status = 'overdue' then 'overdue'
    else 'pending' end)::public.payment_status;
  return new;
end $$;

CREATE FUNCTION public.payment_receipts_touch_payment() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
begin
  if tg_op <> 'INSERT' then
    update public.payments set amount_paid = amount_paid where id = old.payment_id;
  end if;
  if tg_op <> 'DELETE' then
    update public.payments set amount_paid = amount_paid where id = new.payment_id;
  end if;
  return null;
end $$;

CREATE FUNCTION public.trip_clients_stamp_access() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
begin
  if new.access_status is distinct from old.access_status then
    new.access_changed_by := auth.uid();
    new.access_changed_at := now();
  end if;
  return new;
end $$;

REVOKE EXECUTE ON FUNCTION public.payments_apply_receipts() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.payment_receipts_touch_payment() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.trip_clients_stamp_access() FROM public, anon, authenticated;

CREATE TRIGGER payments_apply_receipts BEFORE INSERT OR UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.payments_apply_receipts();
CREATE TRIGGER payment_receipts_touch_payment AFTER INSERT OR UPDATE OR DELETE ON public.payment_receipts
  FOR EACH ROW EXECUTE FUNCTION public.payment_receipts_touch_payment();
CREATE TRIGGER trip_clients_stamp_access BEFORE UPDATE ON public.trip_clients
  FOR EACH ROW EXECUTE FUNCTION public.trip_clients_stamp_access();

UPDATE public.payments SET amount_paid = amount_paid WHERE id IS NOT NULL;

CREATE FUNCTION public.applicable_payments(_trip_id uuid, _client_id uuid) RETURNS SETOF public.payments
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  select p.* from public.payments p
  where p.trip_id = _trip_id
    and (p.client_id = _client_id
      or (p.client_id is null and not exists (
        select 1 from public.payments o where o.trip_id = _trip_id and o.client_id = _client_id)))
$$;

CREATE FUNCTION public.deposit_met(_trip_id uuid, _client_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  select coalesce(sum(p.amount), 0) > 0 and coalesce(sum(p.amount_paid), 0) >= 0.5 * coalesce(sum(p.amount), 0)
  from public.applicable_payments(_trip_id, _client_id) p
$$;

CREATE FUNCTION public.my_locked_trips()
RETURNS TABLE (trip_id uuid, title text, destination text, start_date date, end_date date,
               currency text, amount_due numeric, amount_verified numeric, deposit_needed numeric, payment_link text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  select t.id, t.title, t.destination, t.start_date, t.end_date,
         a.currency, a.due, a.paid, greatest(0, 0.5 * a.due - a.paid),
         (select q.payment_link from public.applicable_payments(tc.trip_id, tc.client_id) q
           where q.payment_link is not null and q.status <> 'paid'
           order by q.due_date nulls last, q.created_at limit 1)
  from public.trip_clients tc
  join public.clients c on c.id = tc.client_id
  join public.trips t on t.id = tc.trip_id
  cross join lateral (
    select min(p.currency) as currency, coalesce(sum(p.amount), 0) as due, coalesce(sum(p.amount_paid), 0) as paid
    from public.applicable_payments(tc.trip_id, tc.client_id) p) a
  where c.user_id = auth.uid() and c.access_enabled
    and tc.access_status = 'auto'
    and t.status = 'published' and not t.is_template
    and not public.deposit_met(tc.trip_id, tc.client_id)
$$;

REVOKE EXECUTE ON FUNCTION public.applicable_payments(uuid, uuid) FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.deposit_met(uuid, uuid) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.applicable_payments(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.deposit_met(uuid, uuid) TO service_role;
REVOKE EXECUTE ON FUNCTION public.my_locked_trips() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.my_locked_trips() TO authenticated, service_role;