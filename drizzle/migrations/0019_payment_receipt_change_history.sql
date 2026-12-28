create table public.payment_receipt_changes (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references public.payment_receipts(id) on delete cascade,
  field text not null check (field in ('reference', 'note')),
  old_value text,
  new_value text,
  changed_by uuid,
  changed_at timestamptz not null default now()
);
create index payment_receipt_changes_receipt_idx on public.payment_receipt_changes (receipt_id, changed_at desc);
grant select on public.payment_receipt_changes to authenticated;
grant all on public.payment_receipt_changes to service_role;
alter table public.payment_receipt_changes enable row level security;
create policy "admins read receipt changes" on public.payment_receipt_changes for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- Written only by the database when a reference or note is corrected.
create or replace function public.payment_receipts_log_changes()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := (select auth.uid());
begin
  if new.reference is distinct from old.reference then
    insert into public.payment_receipt_changes (receipt_id, field, old_value, new_value, changed_by)
    values (new.id, 'reference', old.reference, new.reference, uid);
  end if;
  if new.note is distinct from old.note then
    insert into public.payment_receipt_changes (receipt_id, field, old_value, new_value, changed_by)
    values (new.id, 'note', old.note, new.note, uid);
  end if;
  return null;
end $$;
revoke execute on function public.payment_receipts_log_changes() from public, anon, authenticated;

create trigger payment_receipts_log_changes
  after update of reference, note on public.payment_receipts
  for each row execute function public.payment_receipts_log_changes();

-- History entries cannot be rewritten or removed one by one, by any app role.
create or replace function public.payment_receipt_changes_locked()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'DELETE' and not exists (select 1 from public.payment_receipts r where r.id = old.receipt_id) then
    return old; -- the invoice and its record were deleted
  end if;
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then
    return old; -- cascade from the record being removed with its invoice
  end if;
  raise exception 'The payment change history cannot be altered' using errcode = '42501';
end $$;
revoke execute on function public.payment_receipt_changes_locked() from public, anon, authenticated;
create trigger payment_receipt_changes_locked
  before update or delete on public.payment_receipt_changes
  for each row execute function public.payment_receipt_changes_locked();