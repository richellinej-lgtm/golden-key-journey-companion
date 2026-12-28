-- Verification and void details of a payment record are stamped by the database, never taken from the caller.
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

drop trigger if exists payment_receipts_guard on public.payment_receipts;
create trigger payment_receipts_guard
  before insert or update on public.payment_receipts
  for each row execute function public.payment_receipts_guard();

-- No direct deletion of a payment record; deleting an invoice still cascades.
revoke delete on public.payment_receipts from authenticated;

drop policy if exists "admins manage receipts" on public.payment_receipts;
create policy "admins read receipts" on public.payment_receipts for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));
create policy "admins record receipts" on public.payment_receipts for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "admins void or annotate receipts" on public.payment_receipts for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));