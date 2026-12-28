# Android app (Expo) — backend contract for payment-based access

The Android app and the web portal share one Lovable Cloud backend. Access is decided in the
database; the app must never decide it on its own.

## The rule (already enforced by row-level security)

A signed-in client can read a journey only when all of these hold:
- the journey is published, not a template, and assigned to them (`trip_clients`);
- `clients.access_enabled` is true;
- `trip_clients.access_status` is not `revoked`;
- `access_status` is `granted`, or verified payments reach 50% of what the traveller owes.

"What the traveller owes" = invoices in `payments` with their own `client_id`; if they have none,
the shared invoices (`client_id is null`) of that journey.

Everything below follows the same rule automatically: `trips`, `itinerary_items`,
`trip_documents`, `payments` (own + shared invoices only), files in the private `trip-files`
bucket (signed URLs), and inserts into `experience_requests`.

A stored file is readable only while the journey still lists it (a `trip_documents` row, a
reservation `image_url` or the journey `cover_image_url`). The app already requests only listed
files, so no app change is needed; a signed-URL request for a removed file is refused.

## What the app should do

1. Journeys list: `select * from trips where status = 'published' and is_template = false`.
   Rows the client may not see are simply not returned. Do not treat an empty result as an error.
2. Locked journeys: call the RPC `my_locked_trips()` (no arguments). It returns, for journeys
   assigned but not yet open: `trip_id, title, destination, start_date, end_date, currency,
   amount_due, amount_verified, deposit_needed, payment_link`. Show these as locked cards with a
   button that opens `payment_link` in the external browser. Never collect card details in the app.
3. Journey detail: read `trips`, `itinerary_items`, `payments`, `trip_documents` by `trip_id`.
   If the trip row comes back empty, show "This journey is not available" and go back to the list
   (access may have been revoked while the screen was open).
4. Payment status is read-only for clients. `payments.amount_paid` and `payments.status` are
   calculated from administrator-verified records; clients cannot read those records.
   Cancelled invoices (`payments.cancelled_at` set by an administrator on the website) are never
   returned to clients and are left out of `my_locked_trips()` amounts, so the app needs no change:
   keep listing whatever `payments` returns. Never write `cancelled_at` or delete invoices from the app.

## Staying in step with administrator changes

Realtime is enabled for `trips`, `itinerary_items`, `trip_documents`, `payments`,
`trip_clients` and `clients`. Subscribe with the signed-in Supabase client to all events (`*`)
on these tables (one channel, unique channel name), debounce ~400 ms, then refetch the journeys
list, the locked list and the open journey. Use events only as a "refetch now" signal and never
render from their payload: row-level security filters inserts and updates, but not deletes.

When a client loses access (payment record voided, invoice changed, journey unpublished) the
changed row is no longer visible to them, so the database also bumps `trip_clients.synced_at`
on their own traveller row (signal used by version 1.1) and `client_sync.bumped_at` on their
account row (signal for version 1.2 onwards). Also refetch when the app returns to the
foreground.

## Security update of 26 Dec 2026 (Phase 1, live in the database now)

Version 1.1 keeps working without a rebuild. What changed in the database:

- Experience requests: `status` sent by a client is ignored and stored as `new`. Do not send it,
  and never show a status other than the one read back from the database.
- Experience requests: `experience_id`, when present, must be an experience with `active = true`
  (the catalogue query already returns only those). A request without `experience_id` is still
  accepted. With a `trip_id` the client needs access to that journey; without one the client
  account must be active. Clients cannot update or delete a request.
- `has_role(_user_id, _role)` answers only for the caller's own user id; for any other id it
  returns false. Read the caller's roles from `user_roles` (own rows) or call it with the own id.
- New table `client_sync (user_id, bumped_at)`: one row per client account, readable only by
  that account, with Realtime enabled. `bumped_at` changes whenever an administrator changes
  that client's assignments, invoices, verified payments, access status or active switch.

## Required for version 1.2

1. Live refresh: add `client_sync` to the Realtime subscription (same channel, event `*`, no
   filter needed because row-level security returns only the own row). Treat it exactly like the
   other tables: debounce, then refetch the journeys list, `my_locked_trips()` and the open
   journey. Keep the existing tables in the subscription.
2. Stop relying on `trip_clients` for anything shown on screen or for the refresh signal. After
   1.2 is installed and tested, clients will no longer receive `trip_clients` rows for journeys
   that are draft, archived, templates or revoked, and no update events for them. Locked and
   open journeys must come only from `my_locked_trips()` and `trips`.
3. Signed links: request private image links for 300 seconds and renew them while the image is
   on screen (the web portal renews after 240 seconds); request document links for 60 seconds at
   the moment the user taps the document. Never store a signed link.
4. Experience request form: send `experience_id`, optional `trip_id`, `preferred_date`,
   `guests`, `notes`; omit `status`; omit `user_id` (the database fills it) or send the own id.
5. On a failed request insert (HTTP 403, code 42501) show "This request could not be sent" and
   refetch the catalogue and journeys; the experience was hidden or access changed.
6. Test with the fictional accounts: locked journey, administrator records $500 (unlocks within
   seconds), administrator removes it (locks within seconds) with the app subscribed to
   `client_sync` only, to prove it no longer needs `trip_clients`.

## Security update of 26 Dec 2026, part 2 (live in the database now)

No new build is required for these three rules; version 1.1 keeps working. They are listed so version 1.2 does not rely on the old behaviour.

- **Account linking.** A login is connected to its client record only after the email address is verified (the invitation link was opened, or a verified Google sign-in), the client was invited, and the inviting administrator is still an administrator. Until then the signed-in user has no `clients` row and no role. Version 1.2: when a signed-in user has no `clients` row, show "Your invitation is not active yet. Please contact your concierge." instead of an empty journey list. Never create accounts from the app (`signUp` stays unused).
- **Experience requests.** `created_at` is set by the database for client requests; any value the app sends is ignored, like `status`. Send neither field. Display the `created_at` returned by the insert.
- **Access history.** `trip_clients.access_changed_by` and `access_changed_at` are written by the database only. The client app never writes `trip_clients`; nothing to change.

## Test accounts

Fictional clients are named `TEST …` with `test.*@example.com` addresses, on journeys named
`TEST · …`. They are removed before production use.

## Final journey privacy enforcement of 27 Dec 2026 (live in the database now)

Applied after version 1.2 was installed and tested. A signed-in client now receives a
`trip_clients` row only when it is their own, their account is active, the journey is published
and not a template, and access is not revoked. Rows for draft, archived, template or revoked
journeys are no longer returned, and no change events arrive for them.

- Nothing to change in version 1.2: journeys come from `trips`, locked journeys from
  `my_locked_trips()`, and the refresh signal from `client_sync`.
- Version 1.1 still opens and shows the right journeys, but may not lock a revoked journey
  until the app returns to the foreground; clients should update to 1.2.
- `trip_clients.synced_at` is still written for now; do not rely on it.

## Concierge WhatsApp contact (27 Dec 2026) — needs a small app change

No database change. Default Golden Key Concierge WhatsApp Business number: `17215840828`.

- Open journeys: keep using `trips.concierge_whatsapp` (every journey has a value). If it is
  empty, fall back to `17215840828`.
- Locked journeys and the empty journeys screen: show a "WhatsApp Golden Key Concierge" button
  that opens `https://wa.me/17215840828` in the external browser or WhatsApp. `my_locked_trips()`
  does not return a concierge number; use this default there.
- The button is contact only; it must not change access, payments or the locked state.

## Signature Collections catalogue (27 Dec 2026)

No database structure changed; version 1.2 keeps working. What changed is the content of `experiences`:
- 24 new rows, one per service, grouped by `category`, which now holds the collection name: "The Celebration Collection", "The Signature Arrival Collection", "The Island Collection", "The Worldwide Collection", "The Voyage Collection" (display in this order, rows inside a collection by `created_at`).
- `price_from` is `null` on all of them. Show "Price on request" whenever `price_from` is null or 0; never show "From $0". Administrators may set a price later.
- `image_url` is an absolute https link (goldenkeyjourney.com/__l5e/assets-v1/...), 1200x900 JPEG. Load it as a plain image; it is not a `private:` path.
- The five earlier sample rows have `active = false` and stay in the table for request history. Keep querying `active = true` only.
- New rows are `active = false` until the owner approves them, so an empty catalogue is expected for now: show a friendly empty state with the WhatsApp button (https://wa.me/17215840828).
- Show this note on the catalogue and on the request form: "Availability and pricing are confirmed personally by your concierge. A request is not a booking until your concierge confirms it."
- Requests are unchanged: insert `experience_id`, optional `trip_id`, `preferred_date`, `guests`, `notes`.

Recommended for the next build (1.3), not required: group cards under collection headings, the "Price on request" label, and the note above. Check on a device that 1.2 does not crash or print "null" when `price_from` is null.

## App store privacy and account deletion — required for version 1.4

Status on 27 Dec 2026: final for 1.4. The database part is live (additive; versions 1.1 to 1.3 keep
working without a rebuild) and both website pages are published: `https://goldenkeyjourney.com/privacy`
and `https://goldenkeyjourney.com/delete-account`. The whole workflow was tested on the website with
disposable fictional accounts only, including completion for a client with invoices (invoices kept
without contact details), a client without invoices (record removed), and removal of stored documents
of a journey only that client was on (documents of shared journeys kept).

Fixed values for the app and the store listings:

| What | Value |
| --- | --- |
| Privacy policy URL | `https://goldenkeyjourney.com/privacy` |
| Account deletion URL (Google Play "Delete account URL") | `https://goldenkeyjourney.com/delete-account` |
| Privacy contact | `support@goldenkeysxm.com` |
| Legal entity | Golden Key Concierge LLC, 30 N Gould St, Ste R, Sheridan WY 82801, United States |
| Completion time shown to clients | within 30 days |

### Backend contract (nothing to create; do not change it)

- Table `account_deletion_requests`. A client reads only their own rows and may insert; a client
  cannot update or delete a row. Readable columns the app needs: `id`, `status`
  (`pending`, `withdrawn`, `declined`, `completed`), `requested_at`, `handled_at`, `admin_note`.
- Insert: `supabase.from('account_deletion_requests').insert({ reason })`, `reason` optional free text,
  at most 1000 characters. Send no other field: the database sets `user_id`, `status` and the dates
  itself and discards anything else that is sent.
- One pending request per account: a second insert answers HTTP 409 (Postgres code `23505`).
- Withdraw: RPC `withdraw_my_deletion_request()` with no arguments; returns `true` when a pending
  request was withdrawn, `false` when there was none.
- Completing or declining is administrator-only and happens on the website. The app must never call
  `complete_account_deletion`, never delete rows, files or the login itself, and needs no
  privileged key. Administrator accounts cannot file a request (the insert is refused).

### Required app changes in 1.4

1. **Account screen** in the main navigation: signed-in name and email, "Privacy policy" (opens the
   privacy URL in the external browser), "Delete my account", "Sign out". Account deletion must be
   reachable inside the app in at most two taps from the main navigation, without leaving the app.
2. **Delete my account.** Show what is deleted and what is kept, with the same wording as the public
   deletion page (copy it from the live page once published; do not paraphrase the retention line
   "for as long as accounting and tax law require", it is pending the accountant's confirmation and
   will be updated on the website only). State that nothing is deleted straight away and that the
   concierge completes the request within 30 days.
3. **Confirm identity** before sending: `signInWithPassword` with the signed-in email and the typed
   password. On failure show "That password is not correct." and send nothing. Clients who only ever
   used Google have no password: show "Signed in with Google and never set a password? Use Forgot
   password on the sign-in screen first, or contact your concierge." Do not replace this step with a
   simple "Are you sure?".
   **Enforced by the database since 28 Dec 2026:** the insert in step 4 is accepted only when the
   session it is sent with comes from a `signInWithPassword` made within the last 5 minutes. Keep
   the session that call returns (the SDK does this by default) and insert straight after it. An
   insert without it fails with `password_confirmation_required` (code 42501): show "Please enter
   your password again to confirm it is you." and ask for the password again. No other change is
   needed for 1.4; a build that already follows steps 3 and 4 in this order works as it is.
4. **Send and confirm.** Insert the row as above, then show "Your deletion request has been
   received." On 409 show the pending state instead of an error. On any other failure show "Your
   request could not be recorded. Please try again or contact your concierge."
5. **Request status** on the Account screen, read on open and when the app returns to the foreground:
   `select id, status, requested_at, handled_at, admin_note from account_deletion_requests
   where user_id = <own id> order by requested_at desc limit 1`.
   - `pending`: "Deletion requested on <date>. Your concierge will complete it within 30 days. Until
     then your account stays open and you can withdraw the request. When it is completed, we confirm it
     by email." plus "Withdraw my request"
     (calls the RPC; on `true` show "Your deletion request has been withdrawn.").
   - `declined`: "Your request of <date> was not completed: <admin_note>. You can ask again or
     contact your concierge." and allow a new request.
   - `withdrawn` or no row: allow a request.
6. **After completion** the login no longer exists. The concierge confirms completion once by email to
   the account address; the app sends nothing and shows no completion screen. An access token issued earlier can still read the
   own `completed` row until it expires (up to an hour): treat `completed` as signed out. When a token
   refresh or any request fails with an authentication error, clear the stored session and every
   cached journey, document link and payment detail, and return to the sign-in screen with no crash
   and no retry loop.
7. **Signed-out route.** The sign-in screen links to the privacy URL and to the account deletion URL
   (external browser), so a person who cannot sign in can still ask.
8. **Component (SDK) list.** Give the owner every SDK in the 1.4 build and what each collects and
   sends (Expo modules, crash reporting, analytics, push notifications, over-the-air updates). The
   store data forms must include them. If none collect data, confirm that in writing.
9. **Permissions.** Request none the app does not use (no location, contacts, camera, microphone,
   photo library, advertising ID) and remove unused ones from the manifest.
10. **On-device storage.** Session only, in the device's secure storage; never store signed links,
    documents or payment data; clear caches on sign-out.
11. **Logging.** No names, emails, document links, payment details or deletion reasons in logs or
    crash reports.

iPhone build in addition: if Google sign-in is offered, also offer Sign in with Apple (or offer email
and password only); include Apple's privacy manifest; in-app account deletion (items 1 to 5) is
mandatory for App Store review.

### Store reviewer account (prepared 27 Dec 2026)

A dedicated, fictional client exists for Google Play and App Store reviewers. Enter it under
"App access" (Play Console) and "Sign-In Information" (App Store Connect).

- Sign-in: `richellinej+review@gmail.com`, email and password. The owner sets the password privately
  through the invitation email and enters it in the store consoles herself; never put it in this
  file, in code or in a build.
- Client name: "Golden Key Privé — App Review". Ordinary client role, no administrator access.
- Journey: "The Golden Escape — Review Experience", St. Maarten, 15 to 19 March 2027, published,
  13 itinerary entries, one sample confirmation document, no invoices. Access is granted by an
  administrator, so the journey opens without any payment. Everything in it is fictional.
- Reviewer notes to paste: "Accounts are by invitation only, so there is no sign-up. The account
  provided shows a sample journey; all suppliers and references are fictional. Payments are made
  outside the app through an external link; the sample journey has none. Account deletion: Account
  tab, Delete my account."
- Do not run the deletion acceptance test to completion on this account, and do not remove it while
  the apps are listed. If the journey dates have passed by the time of a later review, ask the
  owner to move them forward.

### Acceptance test for 1.4 (fictional account only, never a real client)

Use a TEST account whose password is known. Never ask an administrator to complete the deletion of
a real client as a test.

1. Wrong password: refused, no request recorded.
2. Correct password: confirmation shown, Account screen shows the pending state after reopening the app.
3. Second request while one is pending: pending state shown, no error, no second row.
4. Withdraw: confirmation shown, "Delete my account" is offered again.
5. Request again; an administrator declines with a note on the website: the note appears in the app.
6. Request again; an administrator completes it on the website: the app returns to the sign-in screen
   on next use, cached data is gone, signing in again is refused.
7. Versions 1.1 to 1.3 on another device still open and show journeys throughout.
