# Roadmap
- [x] Auth, roles, RLS, client & admin portals, demo data
- [ ] Optional: replace demo WhatsApp number and payment links with real ones
- [ ] Wrap for both app stores (user's choice): Capacitor config, privacy policy page, store listing text
  - Blocked on user: publish the app to its own address, open the $25 Google and $99/yr Apple developer accounts, and a Mac with Xcode for the iPhone build

## Payment-based journey access (approved plan, .lovable/plan/)
- [x] Steps A-D: schema, verified payment records, access rule, admin and client screens, live refresh, scenario checks, ANDROID_HANDOFF.md
- [ ] Step E (user): try the TEST clients on web and Android, then publish the web changes
  - Until published, the live site still shows the old payment dropdown, which can no longer mark an invoice paid
- [ ] After the user's review: remove the TEST clients, journeys and invoices
- [ ] Android app (outside this project): locked journey cards and live refresh, per ANDROID_HANDOFF.md
- [ ] User decisions still open: move real bookings from "granted" to the payment rule one by one; 50% fixed vs per journey

## Pre-launch security remediation (plan in .lovable/plan.md, awaiting user approval)
- [ ] Waiting on user approval: apply database rules (request status, active experiences, admin lookup, account creation, refresh signal), web code (shorter links, invitation address list), tests, rescan
- [ ] After approval and tests: publish the web portal (separate approval)
- [ ] After the updated Android build is installed: hide draft and revoked assignments (step 6b)
