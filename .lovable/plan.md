# Golden Key Privé branded emails: Phases 0 and 1 only

Scope of this approval: attach the sending domain and prepare the branded sign-in emails. Phases 2, 3 and 4 are not started and need a separate approval. Nothing has been sent, changed or published so far.

## Your decisions, recorded

1. Sender domain goldenkeysxm.com, replies to support@goldenkeysxm.com.
2. Payment confirmations go only to the authorised payer or invoice recipient. An invoice tied to one client goes to that client. A shared booking invoice has no recorded payer today, so it sends nothing automatically (Phase 2 will propose how the administrator names the recipient).
3. Itinerary updates are sent only by an administrator button.
4. Post-trip review requests use the official Golden Key Concierge Google Reviews link. I do not have that link; I will ask for it before Phase 3.
5. Timed emails at 9:00 AM, America/Curacao.
6. Original logo, navy, champagne gold and ivory, serif headings, one consistent presentation.

## What the review found (unchanged)

- Invitations and password resets are sent today by the backend's built-in sign-in service, from Lovable's default sender with default wording.
- goldenkeysxm.com is verified and active for sending in your workspace but is not attached to this project.
- No outside email provider is configured. No new subscription is needed on your Pro plan.

## Phase 0 — Attach the sending domain (you, about two minutes)

1. After you approve this plan, I show a "Set up email domain" button in the chat.
2. In the window, choose the existing goldenkeysxm.com entry rather than adding a new domain.
3. Confirm. As the domain is already verified, I expect no DNS step.
4. If the window shows any DNS record to add or change, do not continue: tell me what it shows and I will explain it first. I make no DNS change myself.
5. I then check the status and report the exact sending address before going further.

Attaching the domain by itself changes nothing about the emails clients receive.

## Phase 1 — Branded sign-in emails

### Step 1a: Build and preview (not published)
- One shared branded layout: logo header, navy band, ivory panel, champagne gold rule and button, serif headings, tagline "One Key. Endless Experiences.", footer with support@goldenkeysxm.com, WhatsApp +1 (721) 584-0828 and https://goldenkeyjourney.com. Single column for phones. The outer background stays white so every mail app displays it reliably.
- Six templates, which the sign-in service requires as a set: Invitation, Password reset, Confirm sign-up, Sign-in link, Email change, Verification code. Only Invitation and Password reset are used by your portal today; the other four are styled the same so nothing unbranded can ever go out.
- Sender name "Golden Key Privé", replies to support@goldenkeysxm.com.
- I show you a phone-width and a desktop preview image of each of the six, with fictional names and links, and save them to Files.
- You will also be able to see them under More → Emails.

During this step, clients keep receiving the current emails exactly as today, because the new templates only take effect once published and switched on.

### Step 1b: Your review
- You approve or correct the wording and design. Nothing is published before this.

### Step 1c: Publish and test (only after your approval of 1b)
- Publish, then confirm the branded emails are switched on.
- Send one invitation and one password reset to an approved fictional account only (the existing TEST or App Review records at richellinej+… addresses; you name which).
- I check the delivery log, the link, the password page and sign-in, and report the results.
- No invitation or reset is triggered for any existing client record.

One point to be clear about: sign-in emails cannot be limited to test accounts once switched on. From that moment any invitation an administrator sends, or reset a client requests, uses the branded version. I only ever trigger them for the fictional accounts.

## Safeguards you asked me to confirm

Existing sign-in behaviour
- The invitation button, reset request, links, password page, account linking and all sign-in rules stay as they are. Only the look and wording of the emails change.

Duplicates
- Phase 1 adds no new trigger. An invitation is sent only when an administrator presses the button; a reset only when someone requests one. The sign-in service's own hourly sending limit stays in place.

Delivery failures
- Each sign-in email appears under More → Emails with its outcome; rejected and bounced emails are listed there and I can read the same log.
- The Clients screen already tells the administrator when an invitation could not be sent; that stays.

Safe fallback
- Branded sign-in emails can be switched off in one step. Clients then receive the default emails again, as today. This is the rollback if a test shows any problem.
- What I can't confirm from here is how the service behaves if a branded email fails to build at the moment of sending. I will test that during 1c with a fictional account and report it before recommending anything further.

Testing limits
- All test sends go to fictional accounts you approve. No historical payment, journey or request is used; Phase 1 does not read them.

## Not touched
- Database tables, rules and client records; payment verification; the deposit rule; journey access; mobile app files; DNS.
- The privacy policy stays as published. A short addition naming the email delivery service is prepared for your approval together with step 1c.

## Not started (separate approval later)
- Phase 2: welcome, payment confirmation, access activated, request acknowledgement, deletion confirmation, itinerary button, email activity screen, test-address safety list.
- Phase 3: 9:00 AM America/Curacao reminders, arrival-day and thank-you emails.
- Phase 4: switching each email on for real clients.

## Technical details
- Auth templates created with the managed scaffold: React Email files in src/lib/email-templates and the route /lovable/email/auth/webhook. No queue, cron job, email table or migration.
- inviteUserByEmail and resetPasswordForEmail calls and their redirect addresses are left unchanged.
- Sender name set through SITE_NAME; replyTo set in the handler options (@lovable.dev/email-js 0.3.1 or newer).
- Logo served from the published site's /brand path; checked that it loads before use.
- Preview images rendered locally from the templates with fictional data; no send involved.
- Rollback: turn custom auth emails off for the project; the route and templates stay in place unused.
- roadmap.md updated with these phases and the open Google Reviews link.
