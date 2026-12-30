import { travellerAccess, type AccessStatus, type InvoiceLike } from "./access";

/**
 * Documents get a new storage address when access to their journey is withdrawn, so a copy kept by the
 * file service under the old address stops being served. Contents are moved, never rewritten.
 * Until the owner approves it for genuine documents, only fictional test journeys are covered.
 */
export const ROTATION_LIVE = false;
/** While not live: only documents added to a test journey after this moment are moved. */
export const ROTATION_PREVIEW_FROM = "2026-12-30T15:30:00Z";

export type RotationCause = "revoked" | "account_off" | "unpublished" | "payment_voided" | "retry";
export type RotationResult = { moved: number; failed: number; held: number };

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

/**
 * Travellers on the payment rule who could view the journey before a payment record was voided and cannot afterwards.
 * `invoices` is the state after voiding; the voided amount is added back to its invoice for the comparison.
 */
export function travellersLockedByVoid(input: {
  invoices: (InvoiceLike & { id: string })[];
  voidedInvoiceId: string;
  voidedAmount: number;
  travellers: { clientId: string; status: AccessStatus; enabled: boolean }[];
}): string[] {
  const before = input.invoices.map((i) => (i.id === input.voidedInvoiceId ? { ...i, amount_paid: Number(i.amount_paid) + input.voidedAmount } : i));
  return input.travellers
    .filter((t) => travellerAccess({ ...t, invoices: before }).canView && !travellerAccess({ ...t, invoices: input.invoices }).canView)
    .map((t) => t.clientId);
}

/** What to tell the administrator after the access change itself has succeeded. */
export function rotationMessage(r: RotationResult): { tone: "success" | "error"; text: string } | null {
  if (r.failed > 0) {
    return { tone: "error", text: `Access was withdrawn, but ${r.failed} document${r.failed === 1 ? "" : "s"} could not be given a new address. Nothing was lost; use "Try again" under Documents on the journey.` };
  }
  if (r.moved > 0) return { tone: "success", text: `${r.moved} document${r.moved === 1 ? " was" : "s were"} given a new address.` };
  return null;
}
