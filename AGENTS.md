<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Roles live in public.user_roles (admin/client); no account becomes admin automatically, admins are granted in user_roles. Why: invite-only, no self-signup.
- Clients are rows in public.clients; handle_new_user links an auth user by email only once the email is verified (insert or confirmation), signin_proves_email() accepts the account (created by and connected only to email or Google sign-in), the client is active and invited, and clients.invited_by is still an admin. Database triggers own clients.invited_by, trip_clients.access_changed_* and client-sent experience_requests.status/created_at; app code never writes them. Why: no claiming of prepared clients, trustworthy audit fields.
- Client visibility goes through public.can_view_trip(): published, non-template, assigned via trip_clients, client active, access not revoked, and granted by an admin or deposit_met() (verified share of the applicable invoices). Why: one RLS rule for trips, items, docs, payments and storage, shared by web and the Android app.
- payments.amount_paid and status are derived by trigger from public.payment_receipts (admin-only); never write them. payment_receipts_guard stamps verified_*/voided_* from the signed-in administrator; only reference, note and a one-way void can change, receipts cannot be deleted, and reference/note corrections are logged in public.payment_receipt_changes (admin read-only). payments_guard refuses deleting an invoice with any receipt and stamps cancelled_at/cancelled_by; cancelling is refused while a receipt is un-voided or voided without void_reason (refunded/recorded_in_error + void_detail, set once); cancelled invoices are excluded in applicable_payments(), hidden from clients by RLS and skipped by access.ts (display mirror only) and outstanding(). Why: access depends on verified payments, so they need an audit trail.
- Private files live in bucket trip-files under `<trip_id>/...`; images stored as `private:<path>` render via PrivateImage signed URLs. Clients read a file only through public.can_read_trip_file(): a journey they can view still lists the file (trip_documents.storage_path, a reservation image or the cover), whichever journey folder stores it; documents are removed through removeTripDocument() in src/lib/admin-actions.ts, row first. Why: a removed file stays unreadable even when erasing it fails.
- Payments are external links only; never process cards in-app.
- public.client_sync (one timestamp per client account, own row readable) is the live-refresh signal; triggers bump it from trip_clients and clients changes. Clients read a trip_clients row only via assignment_visible(): own, client active, journey published and not a template, access not revoked; locked and open journeys come from my_locked_trips() and trips, never from trip_clients. Why: draft, archived, template and revoked assignments stay private without breaking live locking.
- Invitation links only use origins from src/lib/invite-origin.ts; has_role() answers only for the caller. Why: no redirect to unapproved sites, no role lookup of other accounts.
- experiences.category holds the Signature Collection name; the list and order live in src/lib/collections.ts, and a missing or zero price_from always renders as "Price on request". Why: no schema change, so older Android builds keep working.
- Account deletion goes through public.account_deletion_requests: clients only insert their own request and withdraw via withdraw_my_deletion_request(); only complete_account_deletion() (admin, called from src/lib/account-deletion.functions.ts) marks one completed, removes personal data and keeps payments and payment_receipts, anonymising a client that has invoices of its own; documents of a sole-traveller journey are deleted unless the caller passes one of the keep reasons in src/lib/account-deletion.ts, recorded in documents_kept_reason. Why: store rules need a deletion route, accounting records must survive it.
- App emails are React Email templates in src/lib/email-templates registered in registry.ts and sent only from server code through send-email.ts, each with an idempotency key built from the triggering record's id. Why: one branded layout, no duplicates, no browser-chosen recipients.
- Automated client emails leave only through deliver() in src/lib/client-emails.server.ts (per-email switches EMAIL_LIVE and the test allowlist in client-emails.ts, never throws); once-only emails claim a database marker before sending and release it on failure. Payment confirmations go only to verifiedPaymentAddress(), else "unverified": noted, never sent later. Why: no unapproved recipients, no duplicates, an email fault never undoes the action.
- A client's insert into account_deletion_requests is accepted only when the session's amr claim holds a password sign-in from the last five minutes (checked in account_deletion_requests_guard); clients call signInWithPassword, then insert. Why: the password check cannot be skipped by calling the database directly, and web and Android share one flow.
- Uploaded journey photos are deleted through removeUnusedPhotos() in src/lib/admin-actions.ts, which keeps a file while any reservation or cover in any journey uses it and deletes nothing when that check fails. Why: copied journeys share photo files.
- trips.is_test marks a fictional test journey; business totals read invoices through businessInvoices() in src/lib/trip-utils.ts, and copies are never marked. Why: test amounts stay on file but out of reporting.

- Timed journey emails use the journey-emails workflow, exact due-day sends and timed_email_markers; keep the schedule unregistered until approved. Why: no stale queued emails.
- The Android request callback verifies request_acknowledgements.token; website and Android share its claim/key. Why: once only, no app release.
- Deletion guards keep reason (only completion erases it); login_removed_at sets only once the sign-in is gone, database-stamped, one-way. Why: trustworthy records.
- Itinerary "Last notified" lives in admin-only public.trip_email_state; trips.itinerary_notified_at is only read (latestNotified()), never written or cleared without owner approval. Why: clients select * on trips.
- Documents get new storage addresses after an access withdrawal only through rotateForRequest() in src/lib/document-rotation.server.ts (run as the signed-in administrator): intended address noted in public.document_address_changes (admin-only, append-only) before the file moves, entry updated second, moved back on failure; scope is ROTATION_LIVE in src/lib/document-rotation.ts, changed only with owner approval. Why: cached copies stop being served, no file is ever lost.
