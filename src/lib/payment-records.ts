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
