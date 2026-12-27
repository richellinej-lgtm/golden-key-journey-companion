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
