# Golden Key Privé — handover notes

Read this before rebuilding the app. It lists the rules that must survive the rebuild.

## What this is

A luxury travel concierge web app for Golden Key Concierge (Sint Maarten).
TanStack Start (React 19) + Tailwind CSS v4. Two roles: **administrator** and **client**.
Client portal: trip countdown, day-by-day itinerary, flights, stay, excursions, dining,
documents, payment balances, WhatsApp contact, experience requests.
Administrator portal: clients and invitations, itinerary editor, templates,
assignment, publish/preview, destination catalog, experience requests.

## Backend

Lovable Cloud (Supabase). Everything lives in `public`:
`user_roles`, `clients`, `trips`, `trip_clients`, `trip_items`, `trip_documents`,
`payments`, `experiences`, `experience_requests`.

Row-level security is on for all of them. A client's access to trips, itinerary items,
documents and payments all resolves through one function: `public.can_view_trip()`.

Private files are in the `trip-files` storage bucket under `<trip_id>/...`.
Images stored as `private:<path>` are rendered through signed URLs, never public URLs.

## Auth

Email/password, Google and Lovable sign-in. Public signup is disabled — clients are
invited by email. No account becomes administrator automatically; administrators are
granted in `user_roles`. An invited client's auth user is linked to a prepared `clients`
row by email only after the email is verified and the invitation came from a current
administrator. See `ANDROID_HANDOFF.md` for the current backend contract.

## Rules that must not change

1. Roles come only from `public.user_roles`. Never from user-editable metadata.
2. A client sees only published, non-template trips assigned to them.
3. Payments are external links only. The app never processes card details.
4. Private documents require signed URLs. Nothing private may be public.

## Native-app constraints

- "Continue with Google" does not work inside a webview. Use a native sign-in flow,
  or keep email/password.
- Apple requires "Continue with Apple" whenever another social sign-in is offered.
- `/privacy` is a public page both stores require. Keep it reachable.
- Concierge WhatsApp contact: **+1 721 584 0828**.

## Other files

- `capacitor.config.json` and `MOBILE_APP.md` — for the wrapper route (Capacitor).
  Not needed if the app is rebuilt natively.
- `AGENTS.md` — structural rules for anyone editing this code.
