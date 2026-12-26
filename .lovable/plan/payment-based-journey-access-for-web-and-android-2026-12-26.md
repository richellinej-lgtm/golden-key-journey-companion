# Payment-based journey access for web and Android

Nothing in this plan has been applied. The database and the published site are unchanged.

## What I checked first

- Today, a client sees a journey when it is published, is not a template and is assigned to them. Payment plays no part. One database rule (`can_view_trip`) decides this for journeys, itinerary items, documents, payments and private files.
- Payments are attached to a journey, not to a traveler. Example: the Amalfi journey has three travelers sharing one set of invoices (9,500 total, 4,750 paid), so individual verification is not possible yet.
- An administrator can currently type any "amount paid" figure; there is no record of who confirmed it or when.
- There is no way to switch a client's access off without removing them from the journey.
- Live updates are not switched on for any table.
- One database serves the preview, the published site and the Android app. There is no separate test database.
- The Android app's code is not in this project, so its screens cannot be changed from here.

Current data: 5 clients (2 with accounts), 3 published journeys, 7 journey assignments, 4 invoices.

## What will change

### 1. Verified payments (recorded by hand)
- Each invoice keeps its Mercury link exactly as now. No card details ever enter the app.
- A new "Record verified payment" action for administrators: amount, date received, Mercury reference, optional note. The app stores who verified it and when.
- "Amount paid" and the invoice status (pending, partial, paid) are then calculated from these records and can no longer be typed in directly. A wrong entry is corrected by voiding it, which keeps the history.
- Existing paid amounts are carried over as one opening record per invoice, so no balance changes.

### 2. Individual verification for groups
- Each invoice is marked either "whole booking" or for one named traveler.
- A traveler with their own invoices is judged on those alone. A traveler without their own invoices is covered by the shared booking invoices.
- A client sees their own invoices and the shared ones, never another traveler's.
- Existing invoices start as "whole booking", which matches how they behave today.

### 3. Access rule
A client can open a journey only when all of these hold:
- the journey is published, not a template, and assigned to them;
- their client account is active;
- access for that journey has not been revoked;
- and either verified payments reach 50% of what they owe, or an administrator granted access by hand.

A journey with no invoices gives no access until an administrator grants it.

### 4. Administrator controls
- Clients page: an Active / Deactivated switch per client. Deactivated hides every journey at once.
- Journey editor, per traveler: a status (Awaiting deposit, Active - deposit received, Active - paid in full, Granted by administrator, Revoked) with Grant and Revoke buttons, plus the amount verified so far.
- Everything else in the administrator area, the branding and the catalog stays as it is.

### 5. Locked journeys on the client side
Before the deposit is confirmed, the client sees only a locked card: journey name, dates, amount due, deposit needed and their own Mercury link. No itinerary, bookings or documents. Without this, a client could not reach the link to pay.

### 6. Enforced in the database
The single existing rule is extended, so journeys, itinerary items, bookings, documents, payments, private files and experience requests all follow it automatically, on web and Android alike. Hiding a screen is never the only protection.

### 7. Keeping the Android app in step
- Both apps read the same database, so an itinerary change is already the same data.
- Live updates are switched on for journeys, itinerary items, documents, payments and access, so an open screen refreshes within seconds of an administrator's change, and a revoked client loses the screen without signing out.
- The web portal gets the live refresh in this work. For the Android app I will write a short hand-over note listing exactly what to read and listen to; that change has to be made where the Android app was built.

### 8. Existing bookings and accounts stay intact
- No client, journey, assignment, invoice or file is deleted or renamed.
- Every existing assignment is marked "Granted by administrator" at the moment of the change, so nobody who has access today loses it. You can then move each real booking to the payment rule one at a time.

## Safe testing with fictional clients

Because there is only one database, safety comes from the order of the steps:

```text
Step A  Add the new fields and tables only. Nothing behaves differently.
Step B  Add fictional clients (example.com addresses, clearly labelled TEST)
        and test journeys. Real clients are untouched.
Step C  Switch on the new rule. Real assignments are already "granted",
        so only the fictional clients are subject to the payment rule.
Step D  Run the scenarios below as each fictional client, on web and Android.
Step E  You review. Only then: publish the web changes and remove the TEST data.
```

Scenarios checked:
- no payment recorded: journey locked
- 49% verified: locked; 50%: open; 100%: open
- group booking, shared invoice at 50%: all travelers open
- separately invoiced travelers, one paid and one not: only the paid one open
- revoked on one journey: that journey locked, others open
- account deactivated: everything locked
- another client's journey, documents, files and invoices: never visible
- administrator edits an itinerary item: appears on the open client screen

A ready undo statement restores today's rule in one step if anything looks wrong at Step C.

## Decisions for you

1. Existing clients keep access at the switch (recommended, as above), or should the payment rule apply to them immediately? Applying it immediately would lock Richelline James out of the Sint Maarten journey, which has no invoices.
2. Should the 50% be fixed, or adjustable per journey?
3. Is the locked card with the Mercury link (section 5) acceptable, or should unpaid clients see nothing at all?

## Technical details

Schema (additive):
- `clients.access_enabled boolean not null default true`
- enum `trip_access` (`auto`, `granted`, `revoked`); `trip_clients.access_status trip_access not null default 'auto'`, `access_changed_by`, `access_changed_at`; backfill existing rows to `granted`
- `payments.client_id uuid null references clients(id)` (null = whole booking), indexed
- `payment_receipts` (`payment_id`, `amount`, `received_on`, `reference`, `note`, `verified_by default auth.uid()`, `verified_at`, `voided_at`); admin-only RLS; trigger recalculates `payments.amount_paid` and `status`; a second trigger blocks direct edits of `amount_paid`
- backfill one receipt per invoice with `amount_paid > 0`

Functions (security definer, `search_path = public`, execute for `authenticated` only):
- `deposit_met(trip_id, client_id)`: own invoices if any, else shared ones; `sum(verified) >= 0.5 * sum(amount)` with `sum(amount) > 0`
- `can_view_trip(trip_id)` replaced in place: admin, or linked client with `access_enabled`, published non-template trip, assignment not `revoked`, and `granted` or `deposit_met`. All existing policies and the storage policy on `trip-files` already call it
- `my_locked_trips()`: title, dates, amount due, deposit needed and own payment link for assigned journeys the caller cannot open yet
- `payments` client policy tightened to `can_view_trip(trip_id) and (client_id is null or client_id = own client)`
- realtime publication: `trips`, `itinerary_items`, `trip_documents`, `payments`, `trip_clients`

App code:
- journey editor: travelers panel, invoice "for" selector, record/void payment dialog
- clients page: active switch
- client journeys page: locked cards; live refresh through query invalidation
- `ANDROID_HANDOFF.md`: tables, functions and channels the Expo app should use
- tests: unit tests for the status labels and the 50% boundary; a database scenario script covering the list above, run as the fictional users

Known limits:
- invoices for one traveler are assumed to share a currency
- Android screens for locked journeys and live refresh need a change in the Expo project
