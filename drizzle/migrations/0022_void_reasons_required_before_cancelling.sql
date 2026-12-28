alter table public.payment_receipts
  add column void_reason text,
  add column void_detail text,
  add column void_reason_by uuid,
  add column void_reason_at timestamptz;
alter table public.payment_receipts
  add constraint payment_receipts_void_reason_check check (
    (void_reason is null and void_detail is null)
    or (void_reason in ('refunded', 'recorded_in_error') and voided_at is not null and length(btrim(coalesce(void_detail, ''))) > 0));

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
    new.void_reason := null;
    new.void_detail := null;
    new.void_reason_by := null;
    new.void_reason_at := null;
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
    -- The only change allowed on a voided record: stating once why it was voided.
    if old.void_reason is null and new.void_reason is not null
       and new.reference is not distinct from old.reference
       and new.note is not distinct from old.note
       and new.voided_at is not distinct from old.voided_at
       and new.voided_by is not distinct from old.voided_by then
      new.void_detail := btrim(new.void_detail);
      new.void_reason_by := uid;
      new.void_reason_at := now();
      return new;
    end if;
    if new is distinct from old then
      raise exception 'A voided payment record cannot be changed' using errcode = '42501';
    end if;
    return new;
  end if;

  if new.voided_at is not null then
    new.voided_at := now();
    new.voided_by := uid;
    if new.void_reason is not null then
      new.void_detail := btrim(new.void_detail);
      new.void_reason_by := uid;
      new.void_reason_at := now();
    else
      new.void_detail := null;
      new.void_reason_by := null;
      new.void_reason_at := null;
    end if;
  else
    new.voided_by := null;
    new.void_reason := null;
    new.void_detail := null;
    new.void_reason_by := null;
    new.void_reason_at := null;
  end if;
  return new;
end $$;
revoke execute on function public.payment_receipts_guard() from public, anon, authenticated;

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
      raise exception 'This invoice still holds verified payments; account for each as a refund or a correction before cancelling' using errcode = '23514';
    end if;
    if exists (select 1 from public.payment_receipts r where r.payment_id = new.id and r.voided_at is not null and r.void_reason is null) then
      raise exception 'Record why each voided payment was voided (refund or correction) before cancelling' using errcode = '23514';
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