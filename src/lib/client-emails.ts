/** Rules for the automated client emails. Shared by the server (which decides) and the screens (which only display). */

/** The automated emails, each with its own switch: six sent on an action, four sent on a journey's dates. */
export type EmailSwitch = "welcome" | "payment" | "access" | "itinerary" | "request" | "deletion" | "pre7" | "pre1" | "arrival" | "review";
/**
 * One switch per automated email. While a switch is false, that email reaches only the approved test addresses below
 * and every other client is skipped. A switch is turned on only after the owner approves that email for production.
 */
export const EMAIL_LIVE: Readonly<Record<EmailSwitch, boolean>> = {
  welcome: false,
  payment: true, // Stage 1, approved by the owner on 28 December 2026
  access: false,
  itinerary: false,
  request: false,
  deletion: true, // Stage 1, approved by the owner on 28 December 2026
  // Phase 3 scheduled emails: all off until the owner approves each one.
  pre7: false,
  pre1: false,
  arrival: false,
  review: false,
};
export const EMAIL_SWITCH_LABEL: Record<EmailSwitch, string> = {
  payment: "Payment confirmation",
  deletion: "Account deletion confirmation",
  welcome: "Welcome",
  request: "Request acknowledgement",
  access: "Journey access",
  itinerary: "Itinerary update",
  pre7: "Seven days before arrival",
  pre1: "Day before arrival",
  arrival: "Arrival-day welcome",
  review: "Post-departure review invitation",
};
/** Which switch governs which email template. A template that is not listed is never sent to clients. */
export const TEMPLATE_SWITCH: Readonly<Record<string, EmailSwitch>> = {
  welcome: "welcome",
  "payment-confirmation": "payment",
  "access-activated": "access",
  "itinerary-update": "itinerary",
  "request-acknowledgement": "request",
  "deletion-confirmation": "deletion",
  "journey-seven-days": "pre7",
  "journey-tomorrow": "pre1",
  "journey-arrival": "arrival",
  "journey-review": "review",
};
/** Fictional accounts the owner approved for email testing. */
export const EMAIL_TEST_ALLOWLIST: readonly string[] = ["richellinej+emailtest@gmail.com", "richellinej+deletiontest@gmail.com"];

/** Whether an address may receive an automated email. */
export function mayEmail(address: string | null | undefined, testMode: boolean = true): boolean {
  const a = (address ?? "").trim().toLowerCase();
  if (!a.includes("@") || a.endsWith("@deleted.invalid")) return false;
  return !testMode || EMAIL_TEST_ALLOWLIST.includes(a);
}
/** Whether this email may go to this address: always to an approved test address, to anyone else only once its switch is on. */
export function mayDeliver(template: string, address: string | null | undefined, live: Readonly<Record<EmailSwitch, boolean>> = EMAIL_LIVE): boolean {
  const kind = TEMPLATE_SWITCH[template];
  return mayEmail(address, !(kind !== undefined && live[kind]));
}

/** Dates the business states to clients (payment received, account deleted) are calendar days in this zone, not the server's or the browser's. */
export const BUSINESS_TIME_ZONE = "America/Curacao";
/** "27 December 2026" for a moment in time, as the day it is in the business time zone. */
export function businessDay(at: Date | string | number): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: BUSINESS_TIME_ZONE, day: "numeric", month: "long", year: "numeric" }).format(new Date(at));
}
/** Today's calendar date (yyyy-mm-dd) in the business time zone, for date fields. */
export function businessToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: BUSINESS_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** A payment or request is emailed only at the moment it is recorded, never later. */
export const RECENT_MINUTES = 10;
export function isRecent(iso: string | null | undefined, now: Date = new Date()): boolean {
  const t = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(t)) return false;
  const age = now.getTime() - t;
  return age >= -60_000 && age <= RECENT_MINUTES * 60_000;
}

/** An invoice of one client is confirmed to that client. A shared invoice is confirmed only to the payer the administrator picks among the journey's travellers. */
export function paymentRecipient(invoiceClientId: string | null, payerClientId: string | null | undefined, travellerIds: readonly string[]): string | null {
  if (invoiceClientId) return invoiceClientId;
  return payerClientId && travellerIds.includes(payerClientId) ? payerClientId : null;
}

/**
 * A payment confirmation holds private payment details, so it goes only to the address a client has proven is theirs:
 * the verified sign-in address of their own account. A contact address typed in by an administrator is never used.
 * The address must already have been verified when the payment was recorded, so a confirmation that was held back
 * is not sent later when the client activates their account.
 */
export function verifiedPaymentAddress(account: { email: string | null | undefined; confirmedAt: string | null | undefined } | null, recordedAt: string | null | undefined): string | null {
  if (!account?.email || !account.confirmedAt) return null;
  const confirmed = Date.parse(account.confirmedAt);
  const recorded = recordedAt ? Date.parse(recordedAt) : NaN;
  if (!Number.isFinite(confirmed) || !Number.isFinite(recorded) || confirmed > recorded) return null;
  return account.email;
}

/** Whether a traveller can genuinely open a journey. depositMet comes from the database (public.deposit_met), never from the screen. */
export function accessOpen(i: { published: boolean; template: boolean; linked: boolean; enabled: boolean; status: "auto" | "granted" | "revoked"; depositMet: boolean }): boolean {
  if (!i.published || i.template || !i.linked || !i.enabled) return false;
  return i.status === "granted" || (i.status === "auto" && i.depositMet);
}

/** Travellers are notified of itinerary updates at most once per this many minutes. */
export const ITINERARY_COOLDOWN_MINUTES = 15;
export function itineraryCooldownLeft(lastNotifiedAt: string | null | undefined, now: Date = new Date()): number {
  const t = lastNotifiedAt ? Date.parse(lastNotifiedAt) : NaN;
  if (!Number.isFinite(t)) return 0;
  return Math.max(0, Math.ceil((t + ITINERARY_COOLDOWN_MINUTES * 60_000 - now.getTime()) / 60_000));
}

/**
 * The later of two notice times. During the move of "Last notified" to its administrator-only record,
 * the live website still writes the old journey field, so both are read and the later one counts.
 */
export function latestNotified(a: string | null | undefined, b: string | null | undefined): string | null {
  const ta = a ? Date.parse(a) : NaN;
  const tb = b ? Date.parse(b) : NaN;
  if (!Number.isFinite(ta)) return Number.isFinite(tb) ? (b ?? null) : null;
  if (!Number.isFinite(tb)) return a ?? null;
  return tb > ta ? (b ?? null) : (a ?? null);
}

export type EmailOutcome = "sent" | "test_mode" | "suppressed" | "failed" | "already" | "not_eligible" | "no_recipient" | "unverified";
export type EmailResult = { name: string; outcome: EmailOutcome };

export type EmailKind = "welcome" | "payment" | "access" | "itinerary" | "request" | "pre7" | "pre1" | "arrival" | "review";
export const EMAIL_KIND_LABEL: Record<EmailKind, string> = {
  welcome: "Welcome",
  payment: "Payment confirmation",
  access: "Journey access",
  itinerary: "Itinerary update",
  request: "Request acknowledgement",
  pre7: "Seven days before arrival",
  pre1: "Day before arrival",
  arrival: "Arrival-day welcome",
  review: "Review invitation",
};
export const NOTICE_REASON: Record<string, string> = {
  test_mode: "Held back: this email is not switched on yet",
  suppressed: "Not sent: the client unsubscribed or their address bounced",
  failed: "Not sent: the email service reported a fault",
  unverified: "Not sent: the client has no verified email address yet (account not activated)",
};

/**
 * An email that was not sent is written down for the administrator, so no notification is missed silently.
 * A failed welcome or access email is not: its marker is released and it is tried again by itself.
 */
export function shouldNote(kind: EmailKind, outcome: EmailOutcome): boolean {
  if (outcome === "test_mode" || outcome === "suppressed" || outcome === "unverified") return true;
  return outcome === "failed" && kind !== "welcome" && kind !== "access";
}

/** What the administrator is told about one email; null when there is nothing worth saying. */
export function outcomeMessage(kind: string, r: EmailResult): { tone: "success" | "info" | "error"; text: string } | null {
  switch (r.outcome) {
    case "sent":
      return { tone: "success", text: `${kind} email sent to ${r.name}.` };
    case "test_mode":
      return { tone: "info", text: `Not switched on yet: no ${kind.toLowerCase()} email was sent to ${r.name}.` };
    case "suppressed":
      return { tone: "error", text: `${r.name} has unsubscribed or their address bounced, so no ${kind.toLowerCase()} email was sent.` };
    case "failed":
      return { tone: "error", text: `The ${kind.toLowerCase()} email to ${r.name} could not be sent. Nothing else was affected.` };
    case "unverified":
      return { tone: "error", text: `No ${kind.toLowerCase()} email was sent: ${r.name} has not activated their account, so their email address is not verified. It will not be sent later; please inform them personally.` };
    default:
      return null;
  }
}
