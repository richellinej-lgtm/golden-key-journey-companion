ALTER TABLE public.document_address_changes DROP CONSTRAINT document_address_changes_cause_check;
ALTER TABLE public.document_address_changes ADD CONSTRAINT document_address_changes_cause_check
  CHECK (cause IN ('revoked', 'account_off', 'unpublished', 'payment_voided', 'retry', 'rollback',
                   'traveller_removed', 'payment_rule', 'invoice_changed', 'client_removed'));