/** Display and correction rules for verified payment records. The database enforces them; this only shapes what the screen sends and shows. */
import { BUSINESS_TIME_ZONE } from "./client-emails";

export type RecordText = { reference: string | null; note: string | null };

/**
 * What to save when an administrator corrects a record: only the fields that really changed.
 * "empty" when nothing changed, "reference_required" when the reference would be left blank.
 */
export function correctionPatch(current: RecordText, form: { reference: string; note: string }): Partial<RecordText> | "empty" | "reference_required" {
  const reference = form.reference.trim();
  const note = form.note.trim() || null;
  if (!reference) return "reference_required";
  const patch: Partial<RecordText> = {};
  if (reference !== (current.reference ?? "")) patch.reference = reference;
  if (note !== (current.note ?? null)) patch.note = note;
  return Object.keys(patch).length ? patch : "empty";
}

/** "28 December 2026, 16:54" in the business time zone. */
export function businessMoment(at: Date | string | number): string {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: BUSINESS_TIME_ZONE, day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(at));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("day")} ${get("month")} ${get("year")}, ${get("hour")}:${get("minute")}`;
}

/** Who acted, without exposing another administrator's identity beyond what the screen knows. */
export function actorLabel(actorId: string | null, myId: string | null | undefined): string {
  if (!actorId) return "not recorded";
  return actorId === myId ? "you" : "another administrator";
}

/** Why a verified payment was voided. Cancelling an invoice needs one of these on every voided payment. */
export type VoidReason = "refunded" | "recorded_in_error";
export const VOID_REASON_LABEL: Record<VoidReason, string> = {
  refunded: "Refunded to the client",
  recorded_in_error: "Recorded in error",
};
/** What the detail field must hold for each reason. */
export const VOID_DETAIL_LABEL: Record<VoidReason, string> = {
  refunded: "Refund reference (Mercury)",
  recorded_in_error: "What was wrong",
};
export function isVoidReason(v: string | null | undefined): v is VoidReason {
  return v === "refunded" || v === "recorded_in_error";
}

/** The reason an administrator gives when voiding: both the reason and its detail are required. */
export function voidReasonPatch(form: { reason: string; detail: string }): { void_reason: VoidReason; void_detail: string } | "reason_required" | "detail_required" {
  if (!isVoidReason(form.reason)) return "reason_required";
  const detail = form.detail.trim();
  if (!detail) return "detail_required";
  return { void_reason: form.reason, void_detail: detail };
}

/**
 * Why an invoice cannot be cancelled yet: it still holds verified money ("verified"),
 * or a payment was voided without saying whether it was refunded or a mistake ("unexplained").
 */
export function cancelBlocker(records: { voided_at: string | null; void_reason: string | null }[]): "verified" | "unexplained" | null {
  if (records.some((r) => !r.voided_at)) return "verified";
  if (records.some((r) => !r.void_reason)) return "unexplained";
  return null;
}
export const CANCEL_BLOCKER_MESSAGE: Record<"verified" | "unexplained", string> = {
  verified: "This invoice still holds verified payments. Account for each one first: void it as refunded or as recorded in error.",
  unexplained: "A payment on this invoice was voided without a reason. Record whether it was refunded or recorded in error first.",
};
