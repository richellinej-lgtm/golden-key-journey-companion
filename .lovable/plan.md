# Golden Key Privé client emails: Phase 2 (action emails)

For approval only. Nothing in this plan is built, sent or published yet. Phases 3 and 4 stay unstarted.

## Before Phase 2 starts

1. Phase 1 test, two steps still open in the records: open the password reset email sent at 23:39 UTC to richellinej+emailtest@gmail.com, set a new password, then sign in with it. I then confirm both in the sign-in log.
2. The deep security scan started on 27 Dec 2026 must finish; I report its findings first.

## What Phase 2 adds

Six emails, all in the approved layout (logo, navy, champagne gold, ivory, serif headings, tagline, support email, WhatsApp, portal link), sent from "Golden Key Privé" at noreply@notify.goldenkeysxm.com with replies to support@goldenkeysxm.com.

| Email | Sent when | Goes to | Sent only once because |
|---|---|---|---|
| Welcome | A new client finishes setting their password after an invitation | That client's own verified address | Tied to the client record |
| Payment confirmation | An administrator records a verified payment | The client the invoice belongs to. For a shared invoice, the payer the administrator picks in the same window; no pick, no email | Tied to that one payment record |
| Journey access activated | A traveller's access to a journey opens, by verified deposit or by an administrator | That traveller only | Marked on the traveller's assignment |
| Itinerary update | An administrator presses "Notify travellers" on a journey and confirms | Travellers who currently have access to that journey | Tied to the journey's last saved version |
| Request acknowledgement | A client sends an experience request on the website | That client's own verified address | Tied to that one request |
| Deletion confirmation | An administrator completes a deletion request | The address of the account being deleted | Tied to that one deletion request |

## Safeguards

Recipients
- Every address is read on the server from the client record or the signed-in account, never taken from the browser.
- Only administrators can trigger the payment, access, itinerary and deletion emails; the same administrator check as the invitation button.
- A client can only trigger the welcome and the acknowledgement for themselves, and only for a record created in the last few minutes.

Historical records
- No email is ever sent for a payment, request, journey or deletion that exists before Phase 2 goes live. Payment and request emails are only sent at the moment of recording. Every traveller who already has access is marked as already informed, so the access email cannot go out retroactively.

Test-only mode
- Phase 2 is published in test-only mode: the server sends to an approved list of fictional addresses and silently skips everyone else. The list starts with richellinej+emailtest@gmail.com; you name any others. Real clients receive nothing until you approve Phase 4, when the list is removed.

Failures
- An email that fails never blocks the action behind it: the payment is still recorded, access still opens, the request is still saved, the deletion still completes.
- For administrator actions, the screen says straight away if the email could not be sent. For a deletion, the current manual confirmation step stays as the fallback.
- A client who has unsubscribed or whose address bounced is skipped, and the administrator is told.

Unsubscribe link (your decision needed)
- The email service adds an unsubscribe link to the footer of app emails. It can be left off only for emails a client needs as a record. I propose: payment confirmation and deletion confirmation without the link; welcome, access activated, itinerary update and request acknowledgement with it. A client who unsubscribes stops receiving those four but still receives sign-in emails, payment confirmations and deletion confirmations.

## Administrator screens

- Record payment window: for a shared invoice, a "Send confirmation to" choice listing that journey's travellers, default "No email".
- Journey screen: "Notify travellers of itinerary update" button with a confirmation step showing who will receive it.
- New "Emails" screen: recent emails with date, recipient, type and outcome (sent, rejected, bounced, skipped). History visible for 14 days on your current plan.
- Deletion requests: confirmation shown as sent automatically, or the existing manual step if it failed.

## Build and approval steps

2a. Build the six templates and show phone and desktop previews with fictional data. Nothing published.
2b. You approve the wording and design.
2c. Build the triggers, the three screen changes and test-only mode in preview. Independent code review and security check.
2d. With your approval, publish in test-only mode and test each email using only the fictional account and disposable test records, which I remove afterwards. I report results.
2e. Stop. Real clients are switched on only in Phase 4, with separate approval.

## Limits to know about

- Requests sent from the Android app would not get an acknowledgement in Phase 2; only website requests do. Covering Android needs either a small Android change or a background check, which I would propose with Phase 3. Android needs no change for the other five emails.
- A courtesy email triggered by a client (welcome, acknowledgement) that fails for a temporary reason may leave no entry on the Emails screen. Administrator-triggered failures are always shown on the spot.
- I can't confirm from here how long the email service remembers a "sent once" reference. I check this first in 2c; if it is limited, the welcome also gets a "sent" mark on the client record.
- The public deletion page and privacy policy say the concierge sends the confirmation personally. That wording needs a small update, shown for your approval in 2b.
- Privacy policy addition naming the email delivery service: still to be approved, shown in 2b.

## Not touched

Sign-in, payment verification, the 50% deposit rule, journey access rules, existing client records, DNS, the mobile app.

## Technical details

- Scaffold app emails with the managed tool: registry, server-only sendTemplateEmail helper, preview route. No queue, cron job or email table.
- Templates reuse src/lib/email-templates/layout.tsx. Helper SITE_NAME "Golden Key Privé"; reply-to support@goldenkeysxm.com (confirm the helper accepts it; report if not).
- Server functions in src/lib/client-emails.functions.ts with requireSupabaseAuth and has_role admin check; helpers in client-emails.server.ts. Idempotency keys: welcome-{client id}, payment-confirm-{receipt id}, access-{trip id}-{client id}, itinerary-{trip id}-{client id}-{version}, request-ack-{request id}, deletion-confirm-{request id}. First check in 2c: whether trips.updated_at changes when itinerary items are edited; if not, the version comes from the latest item change.
- Payment and access: after the existing payment_receipts insert succeeds, the admin screen calls the server function with the receipt id; it refuses voided receipts and receipts not verified in the last 10 minutes. The write path for receipts is unchanged.
- One schema addition: trip_clients.access_email_at (timestamp, nullable), set to now() for every assignment that currently has access. Written only by the admin server function. can_view_trip, deposit_met, triggers and policies unchanged. Extra column is ignored by older Android builds.
- Shared invoice payer is chosen per recording and not stored. Optional idea: payments.payer_client_id to remember it.
- essential: true on payment and deletion confirmations only.
- Test-only mode: allowlist constant checked in the server helper before every send; skipped sends return a "skipped (test mode)" result.
- Emails screen: admin-only server function using listEmailLogs from @lovable.dev/email-js.
- Tests in src/test for recipient selection (own invoice, shared invoice with and without payer), the allowlist and the 10-minute rule.
