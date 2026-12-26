# Golden Key Privé — native client application

A separate Expo / React Native client app built around the existing Golden Key Concierge web administrator portal and Supabase schema. This is a native client, not a WebView wrapper. Brand assets supplied in the original project are retained.

## Features

- Invitation-only email/password sign-in. Users complete the initial invitation and password setup on goldenkeyjourney.com, then sign into the mobile app.
- Journeys dashboard with future/past trips and departure countdown.
- All assigned published booking schedules, by date and local destination time; service details, confirmation numbers, meeting points and instructions.
- Per-journey travel, stays, dining and experience views.
- Mercury/existing external HTTPS payment links, received amounts, outstanding balances grouped by currency.
- Private files opened using 5-minute signed URLs; no private itinerary cache on device.
- Curated experience requests, request history, WhatsApp concierge contact, sign-out and privacy policy.
- Fictional, separately marked demo mode when no backend is configured. Demo mode sends no requests, payments or messages to the real service. It is disabled when live configuration is valid.

## Try the preview on a development machine

From the parent directory, run `npm ci` (needed for shared lint tooling). Then:

```sh
cd mobile
npm ci
node --test tests/portal.test.mjs
npx tsc --noEmit
npx --yes @expo/agent-cli dev --android
```

You may also run the corresponding iOS or web development command for your environment. A compatible Expo Go client or development build is required. Scan the QR code produced by the development server if using a phone on the reachable network. When the app opens, choose Explore demo journey. No personal information is needed.

For a web-only development preview, run `npm run web` (this is only a preview of the React Native UI, not the product being released).

## Live integration (use a staging backend first)

1. Copy .env.example to .env locally and supply the authorized staging Supabase URL and publishable/anon key. Only the public key is intended for a mobile app. Never put a service-role key, Mercury credentials, or a real user's credentials into this project.
2. The client reads only assigned, published, non-template trips. This relies on the existing database's RLS; before production launch verify that another client's trip, documents, and payments cannot be fetched with a known ID. The app also explicitly filters by authenticated client assignment.
3. Install Phase 1 web changes in staging: record a 50% deposit in Mercury, enter cumulative received amounts, publish and invite a fictional client, use the invited email/password on the phone, then verify the itinerary, payment, document and experience-request workflows.
4. Verify credential storage on real iOS and Android, secure document links, on-device sign-out and a second-user login, then update bookings from the admin portal and pull to refresh.
5. A published trip currently becomes visible to its assigned authenticated clients under the existing schema. The Phase 1 invitation checks do not provide a full database-level per-traveller payment gate. Group-specific deposit records and new-trip payment RLS require a schema change through Lovable. Do not deploy for real clients until those access rules have been reviewed and tested.
6. Payment verification is manual; no Mercury transaction integration is implemented. Native notifications, offline documents, biometric sign-in, and automatic updates are intentionally not included in this build.

## Produce a device test build

The app has native Android and iOS bundle IDs and an EAS preview/production configuration. An Expo account and project must be set up by the owner; there is no account connected in this supplied source. A signed Android APK is the first recommended deliverable for a real device.

```sh
cd mobile
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile preview
```

This can produce an internal-distribution APK from Expo's build service subject to successful build/account setup. Do not publish to app stores during preview. iOS device distribution and App Store release require Apple signing and developer account setup; Android store release requires its own store account and signing. The production profile disables demo mode and must be configured with the authorized backend public URL/key. Do not set live environment values until staging passes.

## Verification performed

- Expo SDK 58 native dependencies installed in this temporary workspace.
- Expo TypeScript checks: **passed**, no errors.
- Expo lint: **0 errors**, 7 nonblocking React fast-refresh/ref warnings.
- Pure mobile data/scheduling/payment tests: **4 passed**.
- Expo Metro export: **Android, iOS, web bundles exported successfully**.
- Physical device/emulator smoke test: unavailable (no authorized emulator/device; the CLI dev server did not start).
- Local browser runtime check also unavailable in the workspace (Chromium executable missing). No end-to-end UI interaction or actual Supabase login was verified.
- No APK or IPA was built, signed, installed or submitted. No production database writes, emails, Mercury transactions or GitHub changes were made.
- The code uses the current project SDK docs retrieved by Expo's CLI. Optional agent skill installation timed out, but required app libraries and docs installed.

Production checklist: validate real client privacy, payment activation, correct destination time zones, deep link/reset flows, accessibility and device layouts. Replace/upscale store icon to the required vendor dimensions using the original brand asset, test push notifications if added, prepare screenshots and privacy disclosures, and obtain store approvals.
