# Pre-launch security remediation for Golden Key Privé

Nothing in this plan has been applied. The database, the published site and all records are unchanged.

## What I checked first

- The 68 live checks as the fictional client all passed; the deep scan reported 1 important and 7 lower-risk findings. None exposes one client's data to another.
- The catalogue has 5 experiences, all active. There is no separate "published" state for experiences: "active" is the only switch, so "active" is what the new rule will require.
- There are 4 accounts (1 administrator, 2 real clients, 1 TEST client), all confirmed. No invitation is pending right now.
- The web portal and the Android notes both use a client's own traveller row as the "refresh now" signal. Simply hiding revoked or draft assignments would break live locking, so that fix needs a replacement signal (section 6).
- Documents already use 5-minute links; private images use 60-minute links.

## Fixes

### 1. Experience request status (important)
- A request created by a client always starts as "new", whatever the app sends.
- Clients still cannot edit or delete a request. Only administrators change its status.

### 2. Which experiences a client may request
- The experience must exist and be active in the catalogue at the moment of the request.
- The client account must be active.
- A request tied to a journey still needs open access to that journey (deposit rule or administrator grant).
- Existing behaviour kept: an active client may send a general request without a journey.

### 3. Shorter private links
- Private images: 60 minutes reduced to 5 minutes, refreshed automatically while the screen is open.
- Documents: 5 minutes reduced to 1 minute, since the link is opened immediately.
- A link already opened keeps working until it expires; this limits that window, it cannot remove it.

### 4. Invitation links
- The invitation action ignores any address it is sent and uses a fixed approved list: goldenkeyjourney.com, www.goldenkeyjourney.com, the published Lovable address and the preview address. Anything else falls back to goldenkeyjourney.com.

### 5. Administrator permissions, account creation and pending invitations
- Admin lookup: an account can only check its own role, never someone else's.
- The "first account becomes administrator" rule is removed. Your administrator account keeps its role; new administrators are added only by an existing administrator.
- The account-creation routine can no longer be called from outside the database.
- Each invitation records which administrator sent it and when.
- When an invited person creates their account, they are linked to the client record only if: that client was actually invited, the client is still active, and the administrator who sent it is still an administrator. Otherwise the account is created with no client link and sees nothing.
- Deactivating a client therefore also cancels their pending invitation.
- The two real clients and the TEST client are already linked, so nothing changes for them.

### 6. Draft journeys and revoked assignments
- A client will see an assignment only while the journey is published, not a template, the client is active and access is not revoked. An unpaid assignment stays visible, because the locked card needs it.
- To keep live locking and unlocking, a new private "refresh signal" is added per account. It carries only a timestamp, never journey details, and is updated whenever an administrator changes that client's journeys, invoices, verified payments, access or active status.
- This is done in two steps so the current Android build keeps working:
  - Step 6a (now): add the new signal; the web portal listens to both old and new.
  - Step 6b (after the Android update is installed): hide draft and revoked assignments.

### Kept exactly as it is
- The 50% deposit rule, administrator grant and revoke, the client active switch, verified payment records and their history.
- Every client, journey, assignment, invoice, receipt, document and file. No row is deleted or edited; the fixes change rules, not records.

## Does the Android app need a new build?

- Fixes 1, 2, 4 and 5 apply to the Android app immediately, with no new build. One caveat: if the app sends a status with a request, it will simply be stored as "new".
- Fix 3: the web change needs no Android build, but the Android app sets its own link lifetime. Shortening it there needs a new build.
- Fix 6b: needs a new Android build first, so the app listens to the new refresh signal. Until then I leave 6b off and report findings 7 and 8 as still open.
- I cannot see the Android code from this project, so these points are based on the hand-over note, not on the app itself.

`ANDROID_HANDOFF.md` will be updated with: the new refresh signal and how to subscribe, the request rules (status ignored, active experience required), recommended link lifetimes, and the note that assignment rows will disappear for draft or revoked journeys.

## Tests (fictional accounts only)

Run before and after, against TEST clients and TEST journeys only. Each temporary change is made on a TEST row and put back; real rows are compared by fingerprint before and after to prove they are untouched.

- Fully paid client: sees own journey, itinerary, own and shared invoices, opens own document through a signed link; the link fails after expiry; another journey's document is refused.
- 50% and 49% boundary: open at 50%, locked at 49%.
- Deactivated account: sees nothing, cannot request, receives the refresh signal; reactivated restores access.
- Revoked access: journey, documents and invoices hidden; live screen locks without reload; after 6b the assignment row is hidden too.
- Draft journey assigned to a client: nothing visible, including the assignment after 6b.
- Cross-client isolation: two TEST clients on the same and on different journeys; neither reads the other's client record, invoices, documents, files or requests.
- Legitimate experience requests: active client, active experience, with and without a journey: accepted and stored as "new".
- Rejected requests: status "confirmed" sent by a client is stored as "new"; inactive experience refused; locked journey refused; another user's name refused; client edit of a request refused.
- Administrator: changes a request status; grant, revoke and payment rule still work; record and void a verified payment still unlocks and locks live.
- Invitations: an unapproved address is replaced by goldenkeyjourney.com (checked without sending an email); invitation of a deactivated client does not link.
- Admin lookup for another account refused; own role still readable.
- Unit tests for the approved-address list and the link lifetimes; the existing 8 access-rule tests stay.
- A second TEST login is needed for the isolation tests. I will create one fictional account (example.com address, no email sent) and link it to an existing TEST client.

## Order of work

```text
Step 1  Fingerprint real records.
Step 2  Database rules for fixes 1, 2, 5 and 6a (additive; undo statements prepared).
Step 3  Web code for fixes 3, 4 and the new refresh signal. Not published.
Step 4  Run the full test list in the preview; rerun the quick and deep scans.
Step 5  Compare fingerprints; report to you.
Step 6  You approve: publish the web portal.
Step 7  You install the updated Android build; then I apply 6b and retest.
```

Because one database serves the preview, the published site and the Android app, Step 2 takes effect for everyone the moment it runs. That is why it waits for your approval of this plan.

## Decisions for you

1. Step 6b: wait for the Android update (recommended), or apply it now and accept that the current Android build may not lock a revoked journey until the app is reopened?
2. May I create one extra fictional login for the isolation tests?
3. General requests without a journey: keep allowing them for any active client (current behaviour), or require at least one open journey?

## Technical details

Database (one migration for Step 2, a second for 6b):
- `experience_requests`: a `BEFORE INSERT` trigger that sets `status := 'new'` for non-admins (so an older app sending a status is not rejected); policy additionally requires `experience_id is not null and exists (select 1 from experiences e where e.id = experience_id and e.active)`, plus the existing journey/active-client condition. No client UPDATE or DELETE policy exists today; none is added.
- `has_role(_user_id, _role)`: add `_user_id = (select auth.uid())` to the body. All policies and `can_view_trip` already pass `auth.uid()`; `inviteClient` passes the caller's own id.
- `handle_new_user()`: remove the first-admin branch; link only `where lower(email) = lower(new.email) and user_id is null and invited_at is not null and access_enabled and has an admin inviter`; `revoke execute ... from public, anon, authenticated`.
- `clients.invited_by uuid null` (new column, set by `inviteClient`); inviter check uses `user_roles` directly inside the definer function.
- `client_sync (user_id uuid primary key, bumped_at timestamptz)`: RLS `user_id = (select auth.uid())` SELECT only, GRANT SELECT to authenticated, added to `supabase_realtime`. Rows seeded for linked clients. `touch_trip_travellers` and new triggers on `trip_clients` and `clients` upsert `bumped_at = now()` for the affected users.
- 6b: `trip_clients` client SELECT policy becomes own client row `and access_enabled and access_status <> 'revoked'` and trip `published and not is_template` (via a definer helper to avoid policy recursion on `trips`).
- No change to `can_view_trip`, `deposit_met`, `applicable_payments`, `my_locked_trips`, `payments`, `payment_receipts` or storage policies.

Code:
- `src/lib/admin.functions.ts`: allowlist for `redirectTo`, set `invited_by`; allowlist helper in a plain module with a unit test.
- `src/components/gk/PrivateImage.tsx`: 300 s expiry, `staleTime` 4 min, `refetchInterval` 4 min.
- `src/lib/trip-queries.ts`: document link 60 s.
- `src/hooks/use-live-journeys.ts`: add `client_sync`; drop `trip_clients` only after 6b.
- `ANDROID_HANDOFF.md`, `AGENTS.md` rule for the refresh signal, `roadmap.md`.

Known limits:
- A signed link already issued cannot be cancelled before it expires.
- Invitation emails already sent are not recalled; they simply stop linking when the conditions above fail.
- Android behaviour is not verifiable from this project.
