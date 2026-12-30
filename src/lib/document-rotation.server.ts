import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { rotatedPath, rotationCovers, travellersLockedByVoid, type RotationCause, type RotationResult } from "./document-rotation";

type Db = SupabaseClient<Database>;
const BUCKET = "trip-files";

export type RotationRequest =
  | { cause: "revoked"; tripId: string; clientId: string }
  | { cause: "account_off"; clientId: string }
  | { cause: "unpublished"; tripId: string }
  | { cause: "retry"; tripId: string }
  | { cause: "payment_voided"; receiptId: string };

const open = (t: { status: string; is_template: boolean } | null | undefined) => !!t && t.status === "published" && !t.is_template;

/** The journeys whose documents should move, after checking in the database that access really was withdrawn. */
export async function journeysToRotate(db: Db, r: RotationRequest): Promise<string[]> {
  if (r.cause === "retry") return [r.tripId];
  if (r.cause === "unpublished") {
    const { data: t } = await db.from("trips").select("status, is_template").eq("id", r.tripId).maybeSingle();
    return t && !open(t) ? [r.tripId] : [];
  }
  if (r.cause === "revoked") {
    const { data: row } = await db.from("trip_clients").select("access_status, trips!inner(status, is_template)").eq("trip_id", r.tripId).eq("client_id", r.clientId).maybeSingle();
    return row && row.access_status === "revoked" && open(row.trips) ? [r.tripId] : [];
  }
  if (r.cause === "account_off") {
    const { data: c } = await db.from("clients").select("access_enabled").eq("id", r.clientId).maybeSingle();
    if (!c || c.access_enabled) return [];
    const { data: rows } = await db.from("trip_clients").select("trip_id, access_status, trips!inner(status, is_template)").eq("client_id", r.clientId);
    return (rows ?? []).filter((x) => x.access_status !== "revoked" && open(x.trips)).map((x) => x.trip_id);
  }
  const { data: rec } = await db.from("payment_receipts").select("amount, voided_at, payment_id, payments!inner(trip_id)").eq("id", r.receiptId).maybeSingle();
  if (!rec || !rec.voided_at) return [];
  const tripId = rec.payments.trip_id;
  const [trip, invoices, travellers] = await Promise.all([
    db.from("trips").select("status, is_template").eq("id", tripId).maybeSingle(),
    db.from("payments").select("id, client_id, amount, amount_paid, cancelled_at").eq("trip_id", tripId),
    db.from("trip_clients").select("client_id, access_status, clients!inner(user_id, access_enabled)").eq("trip_id", tripId),
  ]);
  if (!open(trip.data) || invoices.error || travellers.error) return [];
  const locked = travellersLockedByVoid({
    invoices: invoices.data,
    voidedInvoiceId: rec.payment_id,
    voidedAmount: Number(rec.amount),
    travellers: travellers.data.map((t) => ({ clientId: t.client_id, status: t.access_status, enabled: t.clients.access_enabled && !!t.clients.user_id })),
  });
  return locked.length ? [tripId] : [];
}

/**
 * Gives every covered document of a journey a new address. The file is moved first and its entry pointed to the new
 * address second; when the second step fails the file is moved back, so a document is never left without its file.
 * Every attempt is written to document_address_changes. Never throws.
 */
export async function rotateJourneyDocuments(db: Db, tripId: string, cause: RotationCause): Promise<RotationResult> {
  const out: RotationResult = { moved: 0, failed: 0, held: 0 };
  const [trip, docs, pending] = await Promise.all([
    db.from("trips").select("is_test").eq("id", tripId).maybeSingle(),
    db.from("trip_documents").select("id, storage_path, created_at").eq("trip_id", tripId),
    db.from("document_address_changes").select("document_id, old_path, new_path, outcome").eq("trip_id", tripId).order("changed_at", { ascending: false }),
  ]);
  if (trip.error || docs.error || !trip.data) { out.failed = 1; return out; }
  const note = async (documentId: string | null, oldPath: string, newPath: string, outcome: "moved" | "failed" | "needs_attention", why: RotationCause = cause) => {
    const { error } = await db.from("document_address_changes").insert({ trip_id: tripId, document_id: documentId, old_path: oldPath, new_path: newPath, cause: why, outcome });
    if (error) console.error("document address change not recorded", error.message);
    return !error;
  };
  // Which files a folder holds; null when the folder could not be read.
  const folders = new Map<string, Set<string> | null>();
  const holds = async (path: string): Promise<boolean | null> => {
    const cut = path.lastIndexOf("/");
    const dir = path.slice(0, cut);
    if (!folders.has(dir)) {
      const { data, error } = await db.storage.from(BUCKET).list(dir, { limit: 1000 });
      folders.set(dir, error ? null : new Set(data.map((f) => f.name)));
    }
    const names = folders.get(dir);
    return names ? names.has(path.slice(cut + 1)) : null;
  };
  const done = new Set<string>();
  for (const doc of docs.data) {
    if (done.has(doc.storage_path)) continue;
    done.add(doc.storage_path);
    if (!rotationCovers(trip.data, doc)) { out.held++; continue; }
    if (pending.error) { out.failed++; continue; }

    // A file that an earlier, interrupted attempt left at its new address is linked up instead of being moved again.
    const earlier = [...new Set(pending.data.filter((p) => p.old_path === doc.storage_path && p.new_path !== doc.storage_path).map((p) => p.new_path))];
    let found: string | null = null;
    let unsure = false;
    for (const candidate of earlier) {
      const there = await holds(candidate);
      if (there === null) { unsure = true; break; }
      if (there) { found = candidate; break; }
    }
    if (unsure) { out.failed++; continue; }
    if (found) {
      const fixed = await db.from("trip_documents").update({ storage_path: found }).eq("storage_path", doc.storage_path).select("id");
      const ok = !fixed.error && fixed.data.length > 0;
      await note(doc.id, doc.storage_path, found, ok ? "moved" : "needs_attention", "retry");
      if (ok) out.moved++; else out.failed++;
      continue;
    }

    const target = rotatedPath(doc.storage_path, Date.now(), crypto.randomUUID().slice(0, 8));
    if (!target) { out.failed++; await note(doc.id, doc.storage_path, doc.storage_path, "failed"); continue; }
    // The intended address is written down before the file moves, so an interrupted attempt can always be finished.
    if (!(await note(doc.id, doc.storage_path, target, "needs_attention"))) { out.failed++; continue; }
    const moved = await db.storage.from(BUCKET).move(doc.storage_path, target);
    if (moved.error) { out.failed++; await note(doc.id, doc.storage_path, target, "failed"); continue; }
    const linked = await db.from("trip_documents").update({ storage_path: target }).eq("storage_path", doc.storage_path).select("id");
    if (linked.error || linked.data.length === 0) {
      const back = await db.storage.from(BUCKET).move(target, doc.storage_path);
      out.failed++;
      if (!back.error) await note(doc.id, doc.storage_path, target, "failed");
      continue;
    }
    out.moved++;
    await note(doc.id, doc.storage_path, target, "moved");
  }
  if (out.moved > 0) {
    // Refreshes the document list of travellers who have the journey open.
    const { error } = await db.from("trip_clients").update({ synced_at: new Date().toISOString() }).eq("trip_id", tripId);
    if (error) console.error("travellers not refreshed after a document move", error.message);
  }
  return out;
}

export async function rotateForRequest(db: Db, r: RotationRequest): Promise<RotationResult> {
  const total: RotationResult = { moved: 0, failed: 0, held: 0 };
  for (const tripId of await journeysToRotate(db, r)) {
    const one = await rotateJourneyDocuments(db, tripId, r.cause);
    total.moved += one.moved; total.failed += one.failed; total.held += one.held;
  }
  return total;
}
