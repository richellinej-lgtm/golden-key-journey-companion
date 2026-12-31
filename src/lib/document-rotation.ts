import { travellerAccess, type AccessStatus, type InvoiceLike } from "./access";

/**
 * Documents get a new storage address when access to their journey is withdrawn, so a copy kept by the
 * file service under the old address stops being served. Contents are moved, never rewritten.
 * Until the owner approves it for genuine documents, only fictional test journeys are covered.
 */
export const ROTATION_LIVE = false;
/** While not live: only documents added to a test journey after this moment are moved. */
export const ROTATION_PREVIEW_FROM = "2026-12-30T15:30:00Z";

export type RotationCause = "revoked" | "account_off" | "unpublished" | "payment_voided" | "traveller_removed" | "payment_rule" | "invoice_changed" | "client_removed" | "retry";
export type WithdrawalCause = Exclude<RotationCause, "retry">;
export type RotationResult = { moved: number; failed: number; held: number };
/** One journey, or every journey a client is assigned to. */
export type RotationScope = { tripId: string } | { clientId: string };
/** The travellers who can view a journey at one moment; `viewers` is null when that journey could not be read. */
export type ViewerSnapshot = { tripId: string; viewers: string[] | null };

export function rotationCovers(trip: { is_test: boolean }, doc: { created_at: string }, live: boolean = ROTATION_LIVE): boolean {
  return live || (trip.is_test && Date.parse(doc.created_at) >= Date.parse(ROTATION_PREVIEW_FROM));
}

/** New address in the same folder, keeping the original file name. Null when the address has no folder. */
export function rotatedPath(oldPath: string, stamp: number, token: string): string | null {
  const cut = oldPath.lastIndexOf("/");
  if (cut <= 0 || cut === oldPath.length - 1) return null;
  const name = oldPath.slice(cut + 1).replace(/^\d{10,}-(?:[0-9a-f]{8}-)?/, "");
  return `${oldPath.slice(0, cut)}/${stamp}-${token}-${name || "document"}`;
}

/** The travellers who can view a journey right now, by the same rule the access badge uses. Nobody can view a draft, archived or template journey. */
export function journeyViewers(input: {
  trip: { status: string; is_template: boolean } | null;
  invoices: InvoiceLike[];
  travellers: { clientId: string; status: AccessStatus; enabled: boolean }[];
}): string[] {
  if (!input.trip || input.trip.status !== "published" || input.trip.is_template) return [];
  return input.travellers.filter((t) => travellerAccess({ ...t, invoices: input.invoices }).canView).map((t) => t.clientId);
}

/** The one rule for every kind of withdrawal: documents move when someone who could view the journey before a change cannot afterwards. */
export function lostAccess(before: string[], now: string[]): string[] {
  const still = new Set(now);
  return before.filter((id) => !still.has(id));
}

/** What to tell the administrator after the access change itself has succeeded. */
export function rotationMessage(r: RotationResult): { tone: "success" | "error"; text: string } | null {
  if (r.failed > 0) {
    return { tone: "error", text: `Access was withdrawn, but ${r.failed} document${r.failed === 1 ? "" : "s"} could not be given a new address. Nothing was lost; use "Try again" under Documents on the journey.` };
  }
  if (r.moved > 0) return { tone: "success", text: `${r.moved} document${r.moved === 1 ? " was" : "s were"} given a new address.` };
  return null;
}
