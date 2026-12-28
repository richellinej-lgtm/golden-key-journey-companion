alter table public.payments add column cancelled_at timestamptz, add column cancelled_by uuid;

create or replace function public.payments_guard()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  uid uuid := (select auth.uid());
  app_caller boolean := session_user = 'authenticator' or current_user in ('anon', 'authenticated', 'service_role');
begin
  if tg_op = 'DELETE' then
    if app_caller and exists (select 1 from public.payment_receipts r where r.payment_id = old.id) then
      raise exception 'An invoice with payment records cannot be deleted; cancel it instead' using errcode = '23503';
    end if;
    return old;
  end if;

  if tg_op = 'INSERT' then
    if app_caller then
      new.cancelled_at := null;
      new.cancelled_by := null;
    end if;
    return new;
  end if;

  if not app_caller then
    return new; -- database maintenance only
  end if;

  if old.cancelled_at is null and new.cancelled_at is not null then
    if uid is null then
      raise exception 'Invoices are cancelled by a signed-in administrator' using errcode = '42501';
    end if;
    if exists (select 1 from public.payment_receipts r where r.payment_id = new.id and r.voided_at is null) then
      raise exception 'Void the payments recorded on this invoice before cancelling it' using errcode = '23514';
    end if;
    new.cancelled_at := now();
    new.cancelled_by := uid;
  elsif new.cancelled_at is null then
    new.cancelled_by := null;
  else
    new.cancelled_at := old.cancelled_at;
    new.cancelled_by := old.cancelled_by;
  end if;
  return new;
end $$;
revoke execute on function public.payments_guard() from public, anon, authenticated;

create trigger payments_guard
  before insert or update or delete on public.payments
  for each row execute function public.payments_guard();

-- No payment can be recorded on a cancelled invoice.
create or replace function public.payment_receipts_guard()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    if current_user in ('anon', 'authenticated', 'service_role') then
      raise exception 'Payment records are recorded by a signed-in administrator' using errcode = '42501';
    end if;
    return new; -- database maintenance only
  end if;

  if tg_op = 'INSERT' then
    if exists (select 1 from public.payments p where p.id = new.payment_id and p.cancelled_at is not null) then
      raise exception 'This invoice is cancelled; restore it before recording a payment' using errcode = '23514';
    end if;
    new.verified_by := uid;
    new.verified_at := now();
    new.voided_at := null;
    new.voided_by := null;
    return new;
  end if;

  if new.id is distinct from old.id
     or new.payment_id is distinct from old.payment_id
     or new.amount is distinct from old.amount
     or new.received_on is distinct from old.received_on
     or new.verified_by is distinct from old.verified_by
     or new.verified_at is distinct from old.verified_at then
    raise exception 'A verified payment record cannot be changed; void it and record a new one' using errcode = '42501';
  end if;

  if old.voided_at is not null then
    if new is distinct from old then
      raise exception 'A voided payment record cannot be changed' using errcode = '42501';
    end if;
    return new;
  end if;

  if new.voided_at is not null then
    new.voided_at := now();
    new.voided_by := uid;
  else
    new.voided_by := null;
  end if;
  return new;
end $$;
revoke execute on function public.payment_receipts_guard() from public, anon, authenticated;

-- Cancelled invoices do not count toward what a traveller owes.
create or replace function public.applicable_payments(_trip_id uuid, _client_id uuid)
 returns setof public.payments
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select p.* from public.payments p
  where p.trip_id = _trip_id
    and p.cancelled_at is null
    and (p.client_id = _client_id
      or (p.client_id is null and not exists (
        select 1 from public.payments o where o.trip_id = _trip_id and o.client_id = _client_id and o.cancelled_at is null)))
$function$;

-- Clients do not see cancelled invoices; administrators keep full access through their own policy.
drop policy if exists "clients view payments" on public.payments;
create policy "clients view payments" on public.payments for select to authenticated
  using (cancelled_at is null and public.can_view_trip(trip_id) and ((client_id is null)
    or public.has_role((select auth.uid()), 'admin'::public.app_role)
    or (client_id in (select c.id from public.clients c where c.user_id = (select auth.uid())))));