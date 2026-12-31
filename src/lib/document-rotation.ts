import { travellerAccess, type AccessStatus, type InvoiceLike } from "./access";

/**
 * Documents get a new storage address when access to their journey is withdrawn, so a copy kept by the
 * file service under the old address stops being served. Contents are moved, never rewritten.
 * Approved by the owner on 31 December 2026 for genuine journeys in Preview; publishing needs her separate approval.
 */
export const ROTATION_LIVE = true;
/**
 * Only documents added after this moment are ever moved. The files uploaded before the protection existed keep their
 * address and contents until the owner separately approves migrating them.
 */
export const ROTATION_COVERS_FROM = "2026-12-30T15:30:00Z";

export type RotationCause = "revoked" | "account_off" | "unpublished" | "payment_voided" | "traveller_removed" | "payment_rule" | "invoice_changed" | "client_removed" | "retry";
export type WithdrawalCause = Exclude<RotationCause, "retry">;
/** Counts of documents (moved, failed, held) and of uploaded photos; "held" means not covered yet. */
export type RotationResult = { moved: number; failed: number; held: number; photosMoved: number; photosFailed: number; photosHeld: number };
export const emptyResult = (): RotationResult => ({ moved: 0, failed: 0, held: 0, photosMoved: 0, photosFailed: 0, photosHeld: 0 });
/** One journey, or every journey a client is assigned to. */
export type RotationScope = { tripId: string } | { clientId: string };
/** The travellers who can view a journey at one moment; `viewers` is null when that journey could not be read. */
export type ViewerSnapshot = { tripId: string; viewers: string[] | null };

export function rotationCovers(trip: { is_test: boolean }, doc: { created_at: string }, live: boolean = ROTATION_LIVE): boolean {
  return (live || trip.is_test) && Date.parse(doc.created_at) >= Date.parse(ROTATION_COVERS_FROM);
}

/**
 * Uploaded photos use the same protection (approved with the documents, 31 December 2026). While the switch is off,
 * a photo moves only when its own folder's journey and every journey showing it are fictional test journeys.
 */
export const PHOTO_ROTATION_LIVE = true;
export function photoRotationCovers(journeys: (boolean | undefined)[], live: boolean = PHOTO_ROTATION_LIVE): boolean {
  return live || (journeys.length > 0 && journeys.every((isTest) => isTest === true));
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

/** "1 document and 2 photos"; empty when both are zero. */
export function fileCount(documents: number, photos: number): string {
  return [documents ? `${documents} document${documents === 1 ? "" : "s"}` : "", photos ? `${photos} photo${photos === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and ");
}

/** What to tell the administrator after the access change itself has succeeded. */
export function rotationMessage(r: RotationResult): { tone: "success" | "error"; text: string } | null {
  if (r.failed + r.photosFailed > 0) {
    return { tone: "error", text: `Access was withdrawn, but ${fileCount(r.failed, r.photosFailed)} could not be given a new address. Nothing was lost; use "Try again" under Documents on the journey.` };
  }
  const moved = r.moved + r.photosMoved;
  if (moved > 0) return { tone: "success", text: `${fileCount(r.moved, r.photosMoved)} ${moved === 1 ? "was" : "were"} given a new address.` };
  return null;
}
