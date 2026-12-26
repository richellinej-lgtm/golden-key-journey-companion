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

## Pre-launch security remediation (approved in phases; plan in .lovable/plan.md)
- [ ] Phase 1 (approved): table snapshots + rollback script; database rules (request status forced to new, active experiences only, own-role lookup, no first-admin rule, deactivated clients not linked, client_sync refresh signal added alongside the old one); web code (5 min image links, 1 min document links, invitation address list, listen to client_sync); tests with fictional accounts; Android 1.1 compatibility check; ANDROID_HANDOFF.md; report
- [ ] Waiting on user approval: publish the web portal
- [ ] Waiting on Android 1.2 built, installed and tested, then user approval: hide draft and revoked assignments; require a recorded invitation before linking a new account
