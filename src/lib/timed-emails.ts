/** Rules for the four scheduled journey emails. Shared by the daily check (which decides) and the screens (which only display). */
import { EMAIL_TEST_ALLOWLIST } from "./client-emails";

export type TimedKind = "pre7" | "pre1" | "arrival" | "review";
export const TIMED_KINDS: readonly TimedKind[] = ["pre7", "pre1", "arrival", "review"];
export const TIMED_TEMPLATE: Readonly<Record<TimedKind, string>> = {
  pre7: "journey-seven-days",
  pre1: "journey-tomorrow",
  arrival: "journey-arrival",
  review: "journey-review",
};
/** The daily check runs within this hour, in the business time zone (America/Curacao). */
export const TIMED_SEND_HOUR = 9;
/** How far ahead the administrator's Upcoming list looks. */
export const UPCOMING_DAYS = 14;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** A calendar date (yyyy-mm-dd) moved by whole days; null when the date is missing or malformed. */
export function addDays(day: string | null | undefined, days: number): string | null {
  if (!day || !DAY.test(day)) return null;
  const t = Date.parse(`${day}T00:00:00Z`);
  if (!Number.isFinite(t)) return null;
  return new Date(t + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * The one calendar day an email belongs to, from the journey's dates as they are stored now:
 * seven days before the start, the day before the start, the start itself, and the day after the end.
 * No date, no email: the review invitation needs an end date that is not before the start.
 */
export function timedDueOn(kind: TimedKind, start: string | null | undefined, end: string | null | undefined): string | null {
  switch (kind) {
    case "pre7":
      return addDays(start, -7);
    case "pre1":
      return addDays(start, -1);
    case "arrival":
      return addDays(start, 0);
    case "review": {
      const s = addDays(start, 0);
      const e = addDays(end, 0);
      return e && (!s || e >= s) ? addDays(e, 1) : null;
    }
  }
}

/** The emails that belong to today. An email is sent on its exact day only: never early, never late. */
export function timedDueToday(today: string, start: string | null | undefined, end: string | null | undefined): TimedKind[] {
  return TIMED_KINDS.filter((k) => timedDueOn(k, start, end) === today);
}

/** Scheduled emails exist only for a published journey that is not a template. Drafts and archived (cancelled) journeys get none. */
export function journeySendsTimedEmails(trip: { status: string; isTemplate: boolean }): boolean {
  return trip.status === "published" && !trip.isTemplate;
}

/** A fictional test journey can only ever reach the approved test addresses, whatever the switches say. */
export function timedMayReach(isTestJourney: boolean, address: string | null | undefined): boolean {
  if (!isTestJourney) return true;
  return EMAIL_TEST_ALLOWLIST.includes((address ?? "").trim().toLowerCase());
}

/** Why a traveller receives no scheduled email; null when they qualify. The deposit answer comes from the database. */
export function travellerExclusion(i: { linked: boolean; enabled: boolean; status: "auto" | "granted" | "revoked"; depositMet: boolean }): string | null {
  if (!i.enabled) return "Client account is switched off";
  if (!i.linked) return "Client has not activated their sign-in";
  if (i.status === "revoked") return "Access to this journey is revoked";
  if (i.status === "auto" && !i.depositMet) return "Deposit not yet verified";
  return null;
}

/** "Sint Maarten" or "Mediterranean cruise, Italy": the destination as entered, with the country when it adds something. */
export function destinationLine(destination: string | null | undefined, country: string | null | undefined): string | undefined {
  const d = (destination ?? "").trim();
  const c = (country ?? "").trim();
  if (!d) return c || undefined;
  return c && !d.toLowerCase().includes(c.toLowerCase()) ? `${d}, ${c}` : d;
}

/** WhatsApp link and label for a journey's own concierge number; undefined when the journey has none, so the official number is used. */
export function whatsappContact(number: string | null | undefined): { url: string; label: string } | undefined {
  const digits = (number ?? "").replace(/\D/g, "");
  return digits.length >= 7 ? { url: `https://wa.me/${digits}`, label: `+${digits}` } : undefined;
}
