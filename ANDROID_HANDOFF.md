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
on their own traveller row; that update is the signal. Also refetch when the app returns to the
foreground.

Experience requests: with a `trip_id` the client needs access to that journey; without one the
client account must be active.

## Test accounts

Fictional clients are named `TEST …` with `test.*@example.com` addresses, on journeys named
`TEST · …`. They are removed before production use.
