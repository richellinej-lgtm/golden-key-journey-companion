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
- [x] Phase 1: snapshots and rollback script in Files (security-phase1/), database rules live, web code changed but not published, 66 scenario checks and unit tests passed, ANDROID_HANDOFF.md updated
- [x] Follow-up fixes (rescan findings): verified email + recorded invitation from a current admin before linking, request timestamps and access history set by the database; rollback in Files (security-phase1b/); 18 checks passed, records unchanged
- [x] Approved test invitation sent through the published portal to richellinej+test2@gmail.com for Richelline James — TEST 2; sender recorded, email unverified and client not linked yet
- [x] Invitation and private password setup confirmed: user screenshot shows published client dashboard; email verified, password set and TEST 2 client linked; no journeys assigned to this invitation-only test account
- [x] Web portal security updates published (commit c43ca11) and checked on goldenkeyjourney.com: admin dashboard, live unlock and relock with a $500 test record (voided), invitation sent to fictional TEST 3 (richellinej+test3@gmail.com)
- [x] TEST 3 invitation opened and password set on the published version (user screenshot of the client dashboard; client linked, role client, no journeys assigned)
- [x] Final journey privacy enforcement applied (approved after Android 1.2 testing): clients no longer read assignments to draft, archived, template or revoked journeys; 29 access checks and 7 live checks passed; rollback in Files (security-phase2/)

## Signature Collections catalogue
- [x] 24 experiences in five collections added (hidden), samples hidden, "Price on request", confirmation note, admin editing, images
- [ ] User: review via Catalog → Preview as a client, then "Show all to clients"; publish the website so clients get the new layout
- [ ] Android 1.2: confirm on a device that a missing price displays cleanly (see ANDROID_HANDOFF.md)
- [ ] Optional: in-app image upload for experiences needs public file storage enabled in workspace Settings → Data

## App store privacy and account deletion (approved 27 Dec 2026)
- [x] Review saved in Files (app-store-privacy/); deletion request table and rules live, rollback in Files (account-deletion/)
- [x] Rewritten /privacy (contact support@goldenkeysxm.com), public /delete-account, client Account screen, admin Deletion requests list
- [x] Tested with a temporary fictional account (13 rule checks, 10 screen checks); all records identical afterwards; ANDROID_HANDOFF.md updated
- [x] Stored documents and a client without invoices tested with disposable records; website published 27 Dec 2026
- [ ] User: retention period from accountant (wording kept as is until then), backup retention to confirm
- [x] Documents kept only with a recorded reason; administrator sends the completion confirmation from their own mailbox and records it (tested with disposable records; not published yet)
- [ ] User: publish the two changes above; set up an email domain if the completion confirmation should be sent automatically
- [ ] User: delete kept documents by hand once the stated reason no longer applies (no reminder built)
- [ ] Android 1.4 (outside this project): Account screen and deletion request per ANDROID_HANDOFF.md; SDK list for the store forms
- [x] Store reviewer account: fictional client "Golden Key Privé — App Review" (richellinej+review@gmail.com), journey "The Golden Escape — Review Experience" with administrator-granted access and no invoices; invitation sent 27 Dec 2026. Keep both when the TEST clients are removed
- [ ] User: open the reviewer invitation, set the password, enter the sign-in in the Play and App Store consoles

## Branded client emails (plan approved 27 Dec 2026, .lovable/plan/; Phases 0 and 1 only)
- [x] Phase 0: sender notify.goldenkeysxm.com attached and active (27 Dec 2026); no DNS change made
- [x] Phase 1a: six branded sign-in email templates built, replies to support@goldenkeysxm.com, previews in Files (client-emails/sign-in-previews); not published, branded emails not active until published
- [x] Phase 1b: templates approved by the owner 27 Dec 2026
- [x] Phase 1c publish: published 27 Dec 2026, email setup complete, branded sign-in emails active for all accounts
- [ ] Phase 1c test: invitation and reset emails logged as sent and received (owner approved branding); richellinej+emailtest@gmail.com activated and linked. Still open in the records: reset link not yet used, no password sign-in recorded after 23:38 UTC. Deep security scan started 27 Dec 2026, findings to report
- [x] Phase 2 plan approved 27 Dec 2026 (.lovable/plan/)
- [x] Phase 2a: six action email templates built (welcome, payment confirmation, access activated, itinerary update, request acknowledgement, deletion confirmation), previews in Files (client-emails/action-email-previews); nothing sends them yet, not published
- [x] Phase 2b: design of the six emails and the unsubscribe arrangement approved by the owner 28 Dec 2026 (payment and deletion confirmations essential, no unsubscribe link)
- [x] Phase 2c: triggers, payer choice, "Notify travellers" button, Email activity screen, test-only mode (only richellinej+emailtest@gmail.com), three "already informed" markers in the database (existing clients and travellers marked, other fields identical); 34 scenario checks with disposable records and 6 real test emails sent, all removed afterwards; not published
- [x] Owner confirmed 28 Dec 2026: all six Phase 2 test emails (welcome, payment confirmation, journey access, itinerary update, request acknowledgement, deletion confirmation) arrived in the Gmail test inbox
- [x] "Not sent" list for administrators (held back, blocked or failed emails), corrected password-page messages, request acknowledgement tested from the Experiences screen as the fictional Email Test client (28 Dec 2026); not published
- [x] Owner confirmed 28 Dec 2026: journey access, itinerary update and automatic deletion confirmation emails received; delivery log and records agree (Deletion Test sign-in and client record removed, request completed, confirmation recorded 01:48 UTC)
- [x] Payment and deletion confirmation dates use the America/Curacao calendar day (28 Dec 2026; not published, not yet seen in a real email)
- [x] Owner confirmed 28 Dec 2026: the USD 400 payment confirmation arrived with balance USD 0.00
- [x] Administrator screens clicked through as support@goldenkeysxm.com on the fictional journey (28 Dec 2026, 10 checks passed): shared invoice "EMAIL TEST — shared balance" with No email, chosen payer and held-back payer; second itinerary notification blocked for 15 min; "Not sent" list and "Mark as handled"; password messages on the page (stubbed replies); date field pre-filled with the Curaçao day
- [ ] Still untested end to end: welcome email on a real activation (the Deletion Test account got none: invitation links open the published site, which has no Phase 2 yet) — to verify with a new fictional account after publishing in test-only mode
- [x] "Last notified" shows the Curaçao day (checked on screen 28 Dec 2026); Email activity times follow the administrator's own device
- [x] Pre-publication corrections (28 Dec 2026, not published): deletion requests need a password confirmed by the sign-in service within 5 minutes (enforced in the database; 10 rule checks, 8 live checks, 3 screen checks with a disposable account; rollback in Files account-deletion/rollback-password-confirmation.sql); unused reservation and cover photos are deleted unless another reservation or journey uses them (7 screen checks); ANDROID_HANDOFF.md updated, no Android change needed
- [ ] Owner: final approval to publish Phase 2 in test-only mode
- [ ] After the owner's tests: remove "EMAIL TEST — Sample Journey", its invoice, "EMAIL TEST — Second Traveller" and any leftover Deletion Test record; take richellinej+deletiontest@gmail.com off the test list
- [ ] Owner: approve the privacy and deletion wording (Files: client-emails/phase-2-privacy-and-deletion-wording_v2.md, complete text), then approve publication in test-only mode
- [ ] Phase 3 (planned, not built): acknowledge requests sent from the Android app with a background check and a per-request marker; no Android change
- [ ] Phase 3 timed emails and Phase 4 go-live not started
- [ ] User: exact Golden Key Concierge Google Reviews link (needed before Phase 3)
- [x] Phase 2 published in test-only mode 28 Dec 2026; welcome, request acknowledgement and invitation confirmed by the owner on the live site
- [x] Deletion confirmation: owner's retest at 22:51 UTC sent no automatic email (likely the live address still served the earlier version); diagnostic deletion at 22:57 UTC on the live site sent and recorded it automatically
- [ ] Owner: one more live deletion to confirm the automatic confirmation from their side; payment, access and itinerary emails not yet repeated on the live site
- [ ] Owner decisions pending (Files, client-emails/): production activation plan (staged, per-type switches), fictional records cleanup (hide now, remove later), fresh deep scan of the published version
- [x] Staged activation plan and archiving approach approved by the owner 28 Dec 2026
- [x] Live site tests with fictional records 28 Dec 2026 (23:10-23:11 UTC): journey access (first-time, once only), payment confirmation (USD 100 fictional payment on the shared EMAIL TEST invoice), itinerary update (second press blocked 15 min), automatic deletion confirmation (22:57 UTC); all in the delivery log
- [x] Six separate email switches built, all off (EMAIL_LIVE); status list on Email activity; not published yet
- [x] Five fictional journeys marked as test and archived, twelve fictional clients switched off; nothing deleted; overview totals leave test journeys out
- [x] Switches published all off; Stage 1 (payment and deletion confirmations) approved and switched on by the owner 28 Dec 2026
- [ ] Report the first genuine Stage 1 events (delivery, failures, duplicates) to the owner before asking for Stage 2 approval; waits on a real payment or deletion
- [x] Owner approved locking the client-submitted deletion reason; rule applied in Phase 3, fictional-account tests passed
- [x] Phase 3 plan approved 28 December 2026 (Curaçao), implementation and fictional testing only; nothing published or activated


## Phase 3 (approved implementation, not publication or activation)
- [x] Four branded scheduled journey emails, four separate switches all off; official Google Review link
- [x] Daily journey-email workflow (9:00–9:59 America/Curacao), schedule deliberately not registered until publication approval
- [x] Read-only Upcoming list on Email activity
- [x] Android request acknowledgement callback, once-only with website path, no app changes
- [x] Client's deletion reason locked; existing completion/anonymisation flow preserved
- [x] 63 fictional scenario checks, plus rule and regression tests; screen and email preview checks
- [x] Failure/unsubscribe checks passed, seven Phase 3 fictional journeys archived and marked test, two test clients switched back off
- [x] Version 4 privacy wording and complete testing report saved in Files (client-emails/)
- [ ] Fresh security scans of completed code (independent review clean)
- [ ] Owner: confirm receipt of the four Phase 3 emails, review Version 4 wording, approve publishing and each activation separately
- [ ] First genuine Stage 1 event report: waits on a genuine payment or deletion; no event created for testing

## Payment confirmation privacy correction (approved and published 28 December 2026, Curaçao)
- [x] Confirmations only to a verified sign-in address; unactivated clients: payment recorded, email suppressed, administrator told, listed under Email activity, never sent later
- [x] 83 automated tests, 17 fictional scenario checks, 4 screen checks; fictional journey archived, test clients switched off
- [x] Published on its own at 01:52 UTC on 29 December 2026 (commit fe13838), with no Phase 3 application code; complete Phase 3 work then restored in Preview (commit b19f182), unpublished

## Version 5 privacy policy (review requested 28 December 2026, Curaçao; not published)
- [x] Clean Version 5 text and review report saved in Files (client-emails/)
- [x] Visitor statistics and click recording switched off site-wide on the owner's instruction (no per-page exclusion exists); verified on the live site
- [ ] Owner: obtain the developer's component and permission list for the released Android build (and iPhone, if any)
- [ ] Owner: legal review of legal bases, international transfers and privacy rights
- [ ] Owner: approve Version 5 and its publication date

## Pre-publication items (requested 28 December 2026, Curaçao; nothing published)
- [x] Account deletion also removes email notes, once-only sending records and the welcome date, also for a profile kept for its invoices (database rule, in effect; 18 fictional checks; rollback in Files account-deletion/)
- [x] Revised Version 5 policy (live / being introduced / planned), pre-publication report and Phase 3 release checklist saved in Files (client-emails/)
- [x] Owner chose publishing the payment confirmation correction on its own; completed 29 December 2026 at 01:52 UTC
- [ ] Owner: approve revised Version 5 and its date; apply it to the privacy and account deletion pages only then
- [x] Scheduling engine test in Preview (29 December 2026, 02:06 UTC): 4 runs passed; one arrival-day email to the approved test address, repeat sent nothing, unapproved address held back; fictional journeys archived, test clients off; report in Files (client-emails/)
- [x] Owner approved both first-morning protections: Preview check restricted to approved fictional journey/account, held-back and unsent emails release eligibility; no publication or schedule registration
  - 88 automated tests pass, including arrival exactly once, changed-date eligibility after held-back sends, unapproved-address blocking and genuine-account isolation; independent review: 0 critical/high. No new emails or database writes; the scoped fictional journey remains archived and its account disabled.
- [ ] Live Android acknowledgement test per the release checklist, on the owner's approval
- [ ] Future, separate from Phase 3: invoice amendment history (changes to an invoice's amount are not logged) as a financial audit improvement
- [ ] Deep security scan of the final saved version before publication
- [x] Owner confirmed 28 Dec 2026 (Curaçao): four scheduled test emails, the Exclusions scenario email and the request acknowledgement received; recipient-side verification complete
- [x] Scheduling engine repeated in Preview with both protections (4 manual runs, 0 due, no email, records unchanged); held-back eligibility and genuine-journey exclusion verified by automated tests only
- [x] Owner confirmed exactly one arrival-day email from the engine test; Section 2 of the release checklist marked completed with its five documented limitations (29 Dec 2026 UTC)
- [x] Final controlled publication plan saved in Files (client-emails/phase-3-controlled-publication-plan.md): publish dormant, Android test, register schedule, first morning test, staged activation
- [ ] Owner: approve the publication plan; then Approval A (publish Phase 3 dormant) only after Version 5 is approved and the deep scan of the final version is read
- [ ] Before activation Stage A: remove the first-morning restriction (src/lib/timed-email-test-scope.ts) as its own tested, approved publication
- [x] Owner approved the release sequence in principle (not publication) with seven conditions; plan version 2 and release readiness report saved in Files (client-emails/)
- [ ] Pre-publication requirements: deep scan result of the release version read by the owner; legal review; mobile build verification; Version 5 approved with date (plus proposed "being tested" sentence)
- [ ] After a successful morning test: pause the daily schedule; remove the fictional-journey restriction only inside approved Stage A, with a test that only day-before and arrival-day can send
- [x] Owner approved the "being tested with fictional accounts" sentence (29 Dec 2026 UTC); Version 5 and the matching account deletion wording applied in Preview only, date still "[publication date]"; 88 tests pass
- [x] Privacy legal review brief and mobile production build verification checklist saved in Files (client-emails/)
- [x] "Last notified" steps A and B (owner approved 29 Dec 2026 UTC, Preview only): administrator-only record trip_email_state added and filled; Preview code uses it and still reads the old field (later of the two counts); 35 fictional checks and 89 tests pass; rollback in Files (client-emails/)
- [ ] "Last notified" step C (publication) and step D (clearing trips.itinerary_notified_at after C): each waits on the owner's separate approval
- [ ] Deep security scan after the "Last notified" change
- [x] Android app source located and reviewed read-only (29 Dec 2026 UTC): GitHub branch golden-key-prive-mobile, folder mobile/, version 1.4.0 (code 5), package com.goldenkeyconcierge.prive; report in Files (client-emails/android-app-source-verification-report.md)
- [x] Owner supplied independent compiled APK inspection of Expo build 786dda06-aefc-4882-949c-331c28a315b8: Android 1.4.0 (5), package, API levels, permissions, SecureStore backup exclusions, OTA disabled and scoped SDK findings recorded in checklist v2 and readiness report v3; no rebuild or publication
- [x] Independent APK evidence retained unchanged in Pre-publication review; checklist v3 records checksum, selected manifest/backup/DEX evidence and GitHub reference resolved to 076854312b3792d6acf6fc7af37a9780b2bb9746 (package/version/profile match)
- [ ] Exact source-to-APK provenance remains open despite matching GitHub reference; future production AAB and Play Data safety verification remain separate, only after approval
- [ ] Owner decision: the GitHub repository is public; make it private if not intended

## Separate release tracks (29 Dec 2026 UTC; documentation only)
- [x] Readiness report v4, mobile checklist v4 and controlled plan v3 saved in Pre-publication review; APK inspection and GitHub findings retained, no completed tests repeated
- [ ] Web / Phase 3: legal and accurate policy review/date, final web security clearance, separately approved timestamp Steps C/D with transition reconciliation; then approved dormant publication, existing internal-APK acknowledgement test, schedule/morning test, pause, separately approved Stage A
- [ ] Android Google Play: approved production build after dependency issue resolution; successful AAB, exact final-AAB source-to-binary provenance, signing/final-artifact/device verification and truthful store/privacy/deletion disclosures; separate submission/release approval
- Shared gates: existing-app compatibility of Lovable Cloud changes and accurate public privacy/deletion information. Production AAB completion is not a web gate; Phase 3 timed-email activation is not an Android gate unless specifically promised.
- [x] Web/Phase 3 pre-publication review (30 Dec 2026 UTC, read-only): Stage 1 settings and delivery record verified (39 emails, test addresses only, no genuine payment or deletion yet), four scheduled controls off, no schedule registered, records unchanged, APK evidence identical; review and deletion wording saved in Files (client-emails/)
- [x] Deep scan of the latest saved version (30 Dec 2026 02:25 UTC, up to date): no critical, six warnings; three accepted admin warnings, legacy Last notified (until step D), new: clients can read trips.is_test, admins can set login_removed_at directly
- [x] Owner decisions 30 Dec 2026 UTC: is_test visibility accepted (recorded in Security); login_removed_at guard applied (set only once the sign-in is gone, database-stamped, one-way; 17 fictional checks, records identical, rollback in Files account-deletion/); Version 5 mobile-apps paragraph corrected in Preview (policy revision 4); 28 Dec unconfirmed test deletion investigated, nothing resent; Step C prepared to travel with the dormant publication; readiness report v5 in Files
- [ ] Deep scan of the version saved 30 Dec 02:35 UTC (refused: one finished minutes earlier); needed before publication
- [ ] Step D: separate approval after Step C is verified live; copy later old-field times first (one fictional journey today)
- [ ] Owner decisions: Version 5 approval and date; mobile-apps paragraph (current text implies Google Play distribution); step C with dormant publication or alone; step D timing
- [x] Final pre-publication review (30 Dec 2026 UTC): iPhone references removed in Preview (policy revision 5, deletion wording v5_v2); Android 1.4.0 vs Version 5 deletion wording comparison, revised legal brief and complete wording document saved in Files (client-emails/); Stage 1 on, all other controls off, no schedule, records identical, no email sent
- [ ] Deep scan started 30 Dec 02:41 UTC on the version with the sign-in removed correction (saved just before the wording-only iPhone removal): read and report the result
- [ ] Android production release decision: update the app's deletion lists to Version 5 (ends the 1.4.0 freeze) or release as frozen with the in-app link (android-deletion-wording-comparison.md, D1–D5)
- [x] Final Version 5 revision 6 in Preview (30 Dec 2026 UTC): children, kept records, open balance, Google/Lovable password confirmation, sent vs delivered, provider retention statements corrected against documentation; fictional tests (no-password account 8 checks, open balance 7 checks); consolidated legal review, readiness report v6 in Files (client-emails/)
- [x] Deep scan 30 Dec 02:44 UTC: no critical, four warnings (three accepted, Last notified until step D), covers the sign-in removed correction; later wording-only changes not covered (rescan refused 02:54 UTC)
- [ ] Blockers: legal review (legal-review-consolidated.md), owner approval of wording and date, owner approval of dormant publication with step C; optional up-to-date deep scan
- [x] Business plan verified read-only (30 Dec 2026 UTC): billing record shows Business; DPA included via the Terms of Service, signed copy saved in Files; SCCs/UK Addendum, AI-training default and workspace controls documented; consolidated legal review v3 (S11–S16), brief v5, readiness report v8 saved; no setting, app file, email control or record changed
- [ ] Adviser: DPA sufficiency and its sensitive-data restriction against stored travel documents (S11), with the rest of the legal review; owner: keep proof of the upgrade date
- [x] Technical preparations (30 Dec 2026 UTC, nothing published): signed DPA compared with the web text (9 differences, S17 added); Business workspace setting recommendations (none changed); 10 simulated-calendar tests added (99 tests pass); Google sign-in deletion test procedure; Android production build plan; list of tests that need publication; all in Files (client-emails/)
- [ ] Owner: new Google account and go-ahead for the Google sign-in deletion test (Preview, creates one fictional client and sends three emails to that address)
- [ ] Owner: Android decisions D1–D3 (deletion wording frozen or updated, version code, order relative to the web release) before any production build
- [ ] Owner: whether to test a real unsubscribe click (blocks the test address until resubscribed)
- [ ] Owner: workspace settings 1–7 are hers to change; record which and when

## Restricted information on Lovable (owner's rule, 30 Dec 2026)
- [x] Read-only assessment: nothing restricted found in fields, 6 stored files or sign-in records; documents saved in Files (client-emails/)
- [x] Support's reply supplied as screenshots and recorded (support-clarification-evidence.md)
- [x] Owner approved P1–P5 and the administrator guidance as operational policy (30 Dec 2026): Version 5 revision 7 in Preview with provider clarifications on hosting, transfers, log retention and email delivery; guidance v3 with remediation procedure; 99 tests pass; not published
- [ ] P6 (dietary/accessibility sentence) deferred to the legal review; the new transfer sentence also needs the adviser
- [ ] Owner: screenshot of the database region settings page before publishing "ours is in the European Union"
- [ ] Owner decisions: "travel documents" wording in emails and screens; public promise to remove restricted information found by mistake
- [ ] Final deep scan of the version to be published (last complete scan predates revision 7)
- [x] Android 1.4.1 (6): wording approved by the owner; source changes prepared in Files (android-1.4.1/), fit commit 0768543, 14 app tests and type check pass; not applied to the mobile branch, nothing built
- [ ] Owner: confirm in Expo that no build has a code above 5; create marker branch android-1.4.0-frozen; apply the five files; send the commit reference for comparison
- [ ] Unsubscribe/resubscribe test (approved): baseline recorded, waits on the owner's click (client-emails/unsubscribe-resubscribe-test-procedure.md)
- [ ] Google sign-in deletion test: waits on the owner's disposable Google address (procedure v2)
- [x] Deep scan of revision 7 (ab74707), 30 Dec 14:32 UTC: no critical, five warnings (three accepted admin ones, Last notified until step D, new: a client whose access is switched off can still read their own experience requests)
- [x] Owner accepted, 30 Dec: a client keeps read-only sight of their own earlier requests after access is withdrawn; verified with fictional accounts (security/revoked-access-verification.md), no database change
- [x] Document protection tested on fictional files, 30 Dec: file settings and re-saving do not help; moving a document to a new address after revocation does (security/document-access-protection-proposal.md)
- [x] Document address rotation approved by the owner 30 Dec for four scenarios (revoke, account off, unpublish, voided payment that locks); built in Preview with an admin-only record, 51 fictional checks and on-screen checks passed (security/document-address-rotation-preview-results.md); limited to new documents on test journeys, not published
- [x] Owner approved the three remaining scenarios 30 Dec (traveller removed, "Use payment rule" without deposit, invoice added): all access-withdrawing administrator actions now share one before/after check, also covering invoice cancel/restore/delete, client removal and completed account deletion; 84 fictional checks, 114 automated tests, void dialog and "Try again" notice checked on screen, independent review (1 high finding fixed), quick security scan clean (security/document-address-rotation-all-scenarios-results.md); Preview only
- [x] Deep security scan of the version with the shared check (d25b517), 31 Dec 01:01 UTC: no critical finding, six warnings on the five topics already decided
- [x] Owner: separate approval to cover genuine documents (switch ROTATION_LIVE) and to publish — given for Preview 31 Dec; publishing still open
- [x] Switched-off page for a disabled client built and verified in Preview, 30 Dec (website only, unpublished; database and Android unchanged)
- Remaining steps for both tracks: client-emails/release-execution-checklist.md in Files
- [ ] End of January 2027: compare Lovable's updated DPA with the saved signed copy
- [x] Remaining screen tests (31 Dec): invoice cancel/restore/delete, client removal, account deletion clicked through in Preview with fictional records, 9 checks passed; records identical afterwards (results in Files: document-rotation-final-checks-results.md)
- [x] Private photos tested (31 Dec): same kept-copy exposure as documents had, links valid 5 minutes; nothing built
- [x] Photo proposal written on the owner's request, 31 Dec (security/private-photo-protection-proposal.md): no uploaded photo exists today; recommends accepting now with a guidance sentence, address change for photos as a prepared next step; nothing built
- [x] Owner chose to protect private photos (31 Dec): built in Preview as an extension of the document mechanism (same check, record and "Try again"); shared photos re-pointed in every journey at once; 56 fictional checks, on-screen test (6 checks), 117 automated tests, review clean, quick scan clean (security/private-photo-rotation-results.md); PHOTO_ROTATION_LIVE off, not published
- [ ] Deep security scan of the version with the photo protection (not run; owner to decide)
- [x] User: Android 1.4.0 device test per android-1.4.0-document-and-photo-rotation-device-test_v2.md (documents and photos)
- [x] Owner accepted the final results and approved the protection for genuine journeys in Preview (31 Dec 02:50 UTC): both switches on in Preview; documents added before 30 Dec 15:30 UTC never move (the six earlier files keep contents and addresses); 16 fictional checks with a disposable non-test journey, 118 tests pass; publication package in Files (security/final-publication-package.md)
- [ ] Deep scan started 31 Dec 02:55 UTC examines 65ae257 (just before the switches were turned on): read and report; then start a scan of the version with the switches on (3ac75b8 or later) before publication
- [ ] Owner: publication approval (blocked by policy date, Version 5 approval, legal review, scan result); optional separate approval to migrate the six earlier files
- [x] Deep scan of the version with photo protection (478617e), 31 Dec 01:49 UTC, reviewed read-only: no critical, six warnings on the same five decided topics, none new and none about the document or photo protection. Legacy Last notified column holds values only on two archived test journeys (no client can see them); removal still waits for owner approval (step D)
- [x] Android device test prepared (31 Dec 02:24 UTC): "The Golden Escape — TEST" published, both fictional travellers switched on, assigned and granted, "Device test voucher" and "Device test reservation" (with photo) added; original settings recorded in Files (security/android-device-test-original-settings.md/.json); no email, no other record changed
- [x] Android 1.4.0 device test done by the owner on a Samsung Galaxy S26 Ultra (31 Dec, about 02:34-02:42 UTC): 6 of 6 passed, document and photo opened without reopening the journey; owner confirmed installed version 1.4.0; version code not displayed; no further device testing unless a material change is introduced
- [x] Test journey restored from the record (31 Dec 02:45 UTC): archived, both accounts off, traveller 1 back to payment rule, traveller 2 removed, the two sample files removed; address-change and Email activity entries of the test kept; all other records, payments, files and email settings identical (security/final-verification-report.md)
- [x] Final release approval checklist saved (security/final-release-approval-checklist.md); nothing approved, switched on or published
- [x] Empty draft "New journey" (created in the portal 02:34 UTC, 31 Dec) removed on the owner's instruction after confirming it was empty; 25 journeys as before, other records identical
- [x] Android 1.4.1 production release preparation reviewed 31 Dec 2026 (Files: android-1.4.1/android-1.4.1-production-release-preparation.md): package still fits the branch, 14 tests pass on a copy; Expo incident of 27 Dec recorded as resolved; nothing built, applied or submitted
- [ ] Owner, before any Android build: highest code in the Expo build list; backend values in Expo's production group; signing key fingerprint; freeze branch; apply the five files
- [ ] Android approvals, each separate: internal test build, production AAB, Play internal testing upload, submission
- [x] Play Console: organisation account under Golden Key Concierge LLC chosen by the owner (D-U-N-S pending; no personal account); Google Play listing draft saved in Files (android-1.4.1/google-play-listing-draft.md), nothing entered or submitted
- [ ] Owner: D-U-N-S number and organisation account registration; feature graphic and fictional-only screenshots; review of the listing draft
- [x] Android 1.4.1 dependency and repository check (31 Dec 2026): dependency and build files identical to 1.4.0, locked install and Expo checks pass, standard repositories only; no change recommended; owner reports highest visible code 5 (final verification before the build)

## Focused Android 1.4.1 account activation — 2 January 2027
- [x] Activated only approved fictional client richellinej+test@gmail.com; read-back confirms enabled and richellinej+test2@gmail.com still disabled. Journey access and harmless-file availability remain separate device checks; no journey, file, financial, email-control or schedule changes made.
- [x] Fictional test account richellinej+test@gmail.com switched off again after the 1.4.1 device checks (2 Jan); 14 of 14 focused checks owner-reported PASS; consolidated results and production AAB pre-build review saved in Files (android-1.4.1/)
- [x] Owner decision (answered 2 Jan): "The Golden Escape — Review Experience" was changed in the portal on 2 Jan 00:37-00:40 UTC (App Review account unassigned, test account assigned, USD 500 invoice with a voided payment record); restore only on her instruction, needed before any Play submission
- [x] Owner approved one production AAB build 2 Jan 02:55 UTC; final pre-build checks passed
- [ ] Owner: start the one approved production AAB build in Expo and supply the .aab; then AAB inspection before any upload
- [x] Done 02:50 UTC — owner answered 2 Jan 02:48-02:49 UTC: restore App Review account on "The Golden Escape — Review Experience" (test account off it) and cancel the USD 500 "Payment" invoice there
- [x] Owner-confirmed 2 Jan 02:55 UTC: App Review sign-in to confirm the sample journey shows, before any Play submission
