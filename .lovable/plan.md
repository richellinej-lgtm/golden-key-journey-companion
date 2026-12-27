# Golden Key Privé automated client emails: review and phased plan

This was a read-only review. Nothing was sent, changed, published or altered in DNS.

## Findings

### How emails are sent today
- Invitations: an administrator presses "Send invitation" on the Clients screen. The backend's built-in sign-in service sends its standard Invite email, and the link leads to the password page on goldenkeyjourney.com.
- Password resets: requested from the sign-in page; the same built-in service sends its standard reset email.
- Both go out from Lovable's default sender with unbranded default wording. No branded templates exist in the project.
- Account deletion confirmations are written by hand: the administrator opens a prepared email in their own mailbox and ticks "I have sent it".
- No other email is sent. Payments, access, itinerary changes and experience requests produce no email.
- The delivery log shows no events in the last 14 days. I can't confirm whether default-sender emails are ever listed there.

### Email domain and provider
- goldenkeysxm.com is already verified and active for sending in your workspace.
- It is not yet attached to this project, so the project cannot send branded email today.
- goldenkeyjourney.com (the portal address) is not set up for email.
- No outside email provider (Resend, SendGrid, Mailgun account of your own, etc.) is configured. The provider would be Lovable's built-in email service.
- Recommended sender: goldenkeysxm.com, with replies directed to support@goldenkeysxm.com. I could not see the exact sending address from here; it is shown in More → Emails once attached.

### Configuration and costs
- Attaching the domain is one step you complete yourself in a setup window. As it is already verified, I expect no DNS change; if the window asks for one, we stop and review.
- No new subscription. Your workspace is on Pro: 50,000 app emails a month are included (4 credits per further 1,000), with hourly limits of 100 app emails and 500 sign-in emails. With 16 clients this is far below the limits.
- The timed emails (reminders, arrival, thank-you) need one background check that runs hourly. Each run uses a small amount of run credits and wakes the database. I have not measured the amount; Phase 3 reports it after the first days.
- Delivery history is visible for 14 days on Pro (30 on Business).

### Things you should know before approving
- Every app email carries a small unsubscribe line added by the email service, except essential ones (payment confirmation, deletion confirmation). It cannot be removed from reminders or thank-you emails. Unsubscribing never blocks sign-in or password emails.
- The service is for client-specific service emails only. None of the nine may carry offers or promotions.
- Journeys store an arrival date but no arrival time or time zone. "24 hours before" therefore means "the day before arrival", sent in the morning, Sint Maarten time.
- Reservations have no "confirmed" state and no change history, so an itinerary update email cannot fire by itself without flooding clients on every edit.
- The preview and the live site share one database, so a test in preview acts on real records. The plan includes a safety list for this.
- The privacy policy currently names no email delivery service and says the concierge sends the deletion confirmation personally. Both need a wording update when the matching phase goes live.
- 10 of 16 client records have no sign-in yet.

## How each email would be triggered

General rules for all nine:
- Sent only by the server, never by the browser or the phone. The server re-reads the record, checks who is asking, and takes the recipient's address from the client record, never from the screen.
- Each email carries a unique key built from the record it belongs to, so a retry or double click cannot send it twice.
- Journey emails go only to travellers who can open that journey at that moment (same rule as the portal). Deactivated or revoked clients receive nothing.

| Email | Trigger | Duplicate protection |
|---|---|---|
| 1a Invitation | Existing "Send invitation" button, restyled template | "Resend" stays a deliberate admin action |
| 1b Welcome | Client finishes setting their password and is linked | Once per account |
| 2 Payment confirmation | Admin records a verified payment | Once per payment record; voided records send nothing |
| 3 Journey access activated | After a payment record, access grant or publication opens a journey | Once per traveller and journey opening |
| 4 Itinerary update | New admin button "Notify travellers of itinerary update" with an optional note | One per press; button confirms before sending |
| 5 Reminders | Hourly check: 7 days before and the day before arrival | Once per traveller, journey, reminder and arrival date |
| 6 Arrival-day welcome | Same check, on the arrival date | Same |
| 7 Thank-you and review | Same check, the day after the end date | Same |
| 8 Request acknowledgement | Client submits an experience request | Once per request |
| 9 Deletion confirmation | Admin completes a deletion | Once per deletion request; manual email stays as fallback |

## Monitoring
- More → Emails shows each email, its outcome and failures, with a preview and "Send test" per template.
- New admin screen "Email activity": recent sent, bounced, rejected and blocked emails by client, read live from the email service (14 days). No email content or new client data is stored in the database.
- When a send fails at the moment of an admin action, the admin sees it on screen immediately.

## Previewing and testing with fictional accounts
- Every template has fictional sample data and can be previewed and test-sent from More → Emails.
- A safety list: until you switch an email type on, it is delivered only to approved test addresses (the existing richellinej+test… and +review accounts). Real clients receive nothing.
- Each phase ends with a full run using the TEST clients and journeys: record a test payment, open access, press the itinerary button, move a test journey's dates to fire the timed emails, then restore everything.
- Checked in phone-width and desktop mail views.

## Android application
- No Android update is required. All emails are sent by the server, and links open the web portal.
- Requests made in the Android app are written straight to the database, so their acknowledgement is picked up by the hourly check (within the hour) rather than instantly. An instant version would need a small Android change later; optional.
- ANDROID_HANDOFF.md would receive a short note only. No mobile app file changes.

## Design
- Logo header (original Golden Key Concierge logo), navy header band, ivory panel, champagne gold rules and buttons, serif headings, tagline "One Key. Endless Experiences.", footer with support@goldenkeysxm.com, WhatsApp +1 (721) 584-0828 and the portal link.
- Single column, large tap targets, readable without images. Outer email background stays white for reliable display in all mail apps.

## Phased implementation

Phase 0 — Setup (you)
- Attach goldenkeysxm.com to this project in the setup window. No DNS edits expected.

Phase 1 — Foundation and sign-in emails
- Shared branded layout; branded Invitation and Password reset (plus the other four standard sign-in emails, which must exist together).
- Safety list and per-email on/off switch.
- Sign-in rules, links and the invitation process itself are unchanged; only the look and wording of the emails change. This adds one server address that the sign-in service calls to fetch the branded email.
- Preview, test with a fictional invitation, your approval, publish.

Phase 2 — Emails tied to an action
- Welcome, payment confirmation, access activated, request acknowledgement, deletion confirmation, itinerary update button.
- Email activity screen.
- Privacy policy and deletion page wording prepared for approval.

Phase 3 — Timed emails
- Hourly check for reminders, arrival-day and thank-you emails, and Android request acknowledgements.
- Report of the running cost after the first days.

Phase 4 — Go live
- Switch each email type on for real clients one at a time, after your approval of each.

## What is not touched
- Sign-in rules, payment verification, the 50% deposit rule, journey access rules, existing client records and mobile app files.
- No database tables or rules are planned. Payment and access records are only read.

## Decisions needed from you
1. Sender: goldenkeysxm.com with replies to support@goldenkeysxm.com (recommended), or set up goldenkeyjourney.com instead (needs DNS records).
2. Shared booking invoices: send the payment confirmation to every active traveller on the journey (recommended), or only when the invoice belongs to one client.
3. Itinerary updates by button (recommended) rather than on every edit.
4. Review request: which link (Google, TripAdvisor, or reply by email)?
5. Morning send time for timed emails: 9:00 Sint Maarten time proposed.

## Technical details
- Auth emails: scaffolded managed auth templates and webhook route at /lovable/email/auth/webhook; templates in src/lib/email-templates. inviteUserByEmail and resetPasswordForEmail calls stay as they are.
- App emails: scaffolded registry and server-only sendTemplateEmail helper; replyTo set to support; one fixed template per server function, no generic send endpoint.
- New server functions (admin-checked via has_role where applicable) called after the existing browser writes: notify receipt, notify access, notify itinerary, welcome, request acknowledgement. They read through the caller's session so RLS and can_view_trip decide. completeAccountDeletion sends email 9 with essential: true and sets confirmation_sent_at.
- Idempotency keys from record IDs (receipt ID, request ID, trip + client + milestone + date). To verify in Phase 1: how long the service remembers a key. If too short for "access activated", the fallback is one "notified at" timestamp on the traveller assignment, brought to you for approval first as a database change.
- Timed emails: one hourly App Workflow under src/lib/workflows (24 runs a day; starts only after publishing) that sends at the chosen morning hour and sweeps unacknowledged requests. No cron job, queue or email table.
- Email activity screen reads listEmailLogs server-side for admins.
- Safety list and switches live in one code file; tests cover recipient selection, key building and the safety list.
