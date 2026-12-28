/** Rules for the automated client emails. Shared by the server (which decides) and the screens (which only display). */

/** While true, only the approved fictional addresses below receive an automated email; everyone else is skipped. */
export const EMAIL_TEST_MODE = true;
/** Fictional accounts the owner approved for email testing. */
export const EMAIL_TEST_ALLOWLIST: readonly string[] = ["richellinej+emailtest@gmail.com"];

/** Whether an address may receive an automated email. */
export function mayEmail(address: string | null | undefined, testMode: boolean = EMAIL_TEST_MODE): boolean {
  const a = (address ?? "").trim().toLowerCase();
  if (!a.includes("@") || a.endsWith("@deleted.invalid")) return false;
  return !testMode || EMAIL_TEST_ALLOWLIST.includes(a);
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

export type EmailOutcome = "sent" | "test_mode" | "suppressed" | "failed" | "already" | "not_eligible" | "no_recipient";
export type EmailResult = { name: string; outcome: EmailOutcome };

/** What the administrator is told about one email; null when there is nothing worth saying. */
export function outcomeMessage(kind: string, r: EmailResult): { tone: "success" | "info" | "error"; text: string } | null {
  switch (r.outcome) {
    case "sent":
      return { tone: "success", text: `${kind} email sent to ${r.name}.` };
    case "test_mode":
      return { tone: "info", text: `Test mode: no ${kind.toLowerCase()} email was sent to ${r.name}.` };
    case "suppressed":
      return { tone: "error", text: `${r.name} has unsubscribed or their address bounced, so no ${kind.toLowerCase()} email was sent.` };
    case "failed":
      return { tone: "error", text: `The ${kind.toLowerCase()} email to ${r.name} could not be sent. Nothing else was affected.` };
    default:
      return null;
  }
}
