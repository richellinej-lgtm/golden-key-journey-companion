import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { emptyResult, journeyViewers, lostAccess, photoRotationCovers, rotatedPath, rotationCovers, type RotationCause, type RotationResult, type RotationScope, type ViewerSnapshot } from "./document-rotation";
import { PRIVATE_PREFIX, photoPath } from "./trip-photos";

type Db = SupabaseClient<Database>;
const BUCKET = "trip-files";

/** `before` is who could view each journey just before the change; null when that could not be read. */
export type RotationRequest = { cause: RotationCause; scope: RotationScope; before: ViewerSnapshot[] | null };

async function scopeTrips(db: Db, scope: RotationScope): Promise<string[] | null> {
  if ("tripId" in scope) return [scope.tripId];
  const { data, error } = await db.from("trip_clients").select("trip_id").eq("client_id", scope.clientId);
  return error ? null : data.map((r) => r.trip_id);
}

/** Who can view the journey right now, read from the database. Null when it could not be read. */
export async function viewersNow(db: Db, tripId: string): Promise<string[] | null> {
  const [trip, invoices, travellers] = await Promise.all([
    db.from("trips").select("status, is_template").eq("id", tripId).maybeSingle(),
    db.from("payments").select("id, client_id, amount, amount_paid, cancelled_at").eq("trip_id", tripId),
    db.from("trip_clients").select("client_id, access_status, clients!inner(user_id, access_enabled)").eq("trip_id", tripId),
  ]);
  if (trip.error || invoices.error || travellers.error) return null;
  return journeyViewers({
    trip: trip.data,
    invoices: invoices.data,
    travellers: travellers.data.map((t) => ({ clientId: t.client_id, status: t.access_status, enabled: t.clients.access_enabled && !!t.clients.user_id })),
  });
}

/** Taken just before a change that can withdraw access. Null only when the journeys themselves could not be listed; a journey that could not be read is kept with `viewers: null`, so its documents still move. */
export async function snapshotViewers(db: Db, scope: RotationScope): Promise<ViewerSnapshot[] | null> {
  const trips = await scopeTrips(db, scope);
  if (!trips) return null;
  return Promise.all(trips.map(async (tripId) => ({ tripId, viewers: await viewersNow(db, tripId) })));
}

/**
 * The journeys whose documents should move: those where someone who could view before the change cannot now,
 * checked against the database. When the comparison is not possible the documents move to be safe.
 * Null when the journeys themselves could not be found.
 */
export async function journeysToRotate(db: Db, r: RotationRequest): Promise<string[] | null> {
  const scope = r.scope;
  // Once a client is removed their journeys can no longer be listed, so without the earlier note the problem is reported instead.
  if (!r.before && r.cause === "client_removed") return null;
  if (r.cause === "retry" || !r.before) return scopeTrips(db, scope);
  const mine = "tripId" in scope ? r.before.filter((b) => b.tripId === scope.tripId) : r.before;
  const out = new Set<string>();
  for (const b of mine) {
    if (out.has(b.tripId)) continue;
    if (b.viewers === null) { out.add(b.tripId); continue; }
    if (!b.viewers.length) continue;
    const now = await viewersNow(db, b.tripId);
    if (now === null || lostAccess(b.viewers, now).length > 0) out.add(b.tripId);
  }
  return [...out];
}

type Target = { kind: "document" | "photo"; path: string; documentId: string | null; covered: boolean; shownIn: string[] };

/** The journey's uploaded photos (reservation photos and the cover) with every journey that shows each one. Null when they could not be read. */
async function photoTargets(db: Db, tripId: string, cover: string | null): Promise<Target[] | null> {
  const items = await db.from("itinerary_items").select("image_url").eq("trip_id", tripId).like("image_url", `${PRIVATE_PREFIX}%`);
  if (items.error) return null;
  const values = [...new Set([...items.data.map((r) => r.image_url), cover].filter((v): v is string => photoPath(v) !== null))];
  if (!values.length) return [];
  // A copied journey shares its photos with the original, so every journey showing a photo is found before it moves.
  const [inItems, asCover] = await Promise.all([
    db.from("itinerary_items").select("image_url, trip_id").in("image_url", values),
    db.from("trips").select("id, cover_image_url").in("cover_image_url", values),
  ]);
  if (inItems.error || asCover.error) return null;
  const shown = new Map<string, Set<string>>(values.map((v) => [v, new Set<string>()]));
  for (const r of inItems.data) if (r.image_url) shown.get(r.image_url)?.add(r.trip_id);
  for (const r of asCover.data) if (r.cover_image_url) shown.get(r.cover_image_url)?.add(r.id);
  const folderOf = (v: string) => (photoPath(v) ?? "").split("/")[0] ?? "";
  const ids = [...new Set(values.flatMap((v) => [folderOf(v), ...(shown.get(v) ?? [])]))];
  const journeys = await db.from("trips").select("id, is_test").in("id", ids);
  if (journeys.error) return null;
  const test = new Map(journeys.data.map((t) => [t.id, t.is_test]));
  return values.map((v) => {
    const shownIn = [...(shown.get(v) ?? [])];
    return { kind: "photo" as const, path: photoPath(v) ?? "", documentId: null, shownIn, covered: photoRotationCovers([folderOf(v), ...shownIn].map((id) => test.get(id))) };
  });
}

/**
 * Gives every covered document and uploaded photo of a journey a new address. The file is moved first and everything
 * that lists it is pointed to the new address second; when the second step fails the file is moved back, so nothing is
 * ever left without its file. Every attempt is written to document_address_changes. Never throws.
 * `fresh` holds the addresses already given during this request, so a photo shared by two journeys moves once.
 */
export async function rotateJourneyFiles(db: Db, tripId: string, cause: RotationCause, fresh: Set<string> = new Set()): Promise<RotationResult> {
  const out = emptyResult();
  const [trip, docs] = await Promise.all([
    db.from("trips").select("is_test, cover_image_url").eq("id", tripId).maybeSingle(),
    db.from("trip_documents").select("id, storage_path, created_at").eq("trip_id", tripId),
  ]);
  if (trip.error || docs.error || !trip.data) { out.failed = 1; return out; }
  const journey = trip.data;
  const photos = await photoTargets(db, tripId, journey.cover_image_url);
  if (!photos) out.photosFailed = 1;
  const targets: Target[] = [
    ...docs.data.map((d) => ({ kind: "document" as const, path: d.storage_path, documentId: d.id, covered: rotationCovers(journey, d), shownIn: [tripId] })),
    ...(photos ?? []),
  ];
  const count = (t: Target, what: "moved" | "failed" | "held") => {
    if (t.kind === "document") out[what]++;
    else if (what === "moved") out.photosMoved++;
    else if (what === "failed") out.photosFailed++;
    else out.photosHeld++;
  };

  // Earlier attempts: for documents by journey, for photos by address, because a shared photo may have been moved from another journey.
  const photoPaths = (photos ?? []).map((t) => t.path);
  const [byTrip, byPath] = await Promise.all([
    db.from("document_address_changes").select("old_path, new_path").eq("trip_id", tripId).order("changed_at", { ascending: false }),
    photoPaths.length
      ? db.from("document_address_changes").select("old_path, new_path").in("old_path", photoPaths).order("changed_at", { ascending: false })
      : Promise.resolve({ data: [] as { old_path: string; new_path: string }[], error: null }),
  ]);
  const earlierKnown = !byTrip.error && !byPath.error;
  const earlier = [...(byTrip.data ?? []), ...(byPath.data ?? [])];

  const note = async (t: Target, newPath: string, outcome: "moved" | "failed" | "needs_attention", why: RotationCause = cause) => {
    const { error } = await db.from("document_address_changes").insert({ trip_id: tripId, document_id: t.documentId, kind: t.kind, old_path: t.path, new_path: newPath, cause: why, outcome });
    if (error) console.error("address change not recorded", error.message);
    return !error;
  };
  /** Points everything that lists the file to its new address; false when nothing was changed. */
  const relink = async (t: Target, to: string): Promise<boolean> => {
    if (t.kind === "document") {
      const r = await db.from("trip_documents").update({ storage_path: to }).eq("storage_path", t.path).select("id");
      return !r.error && r.data.length > 0;
    }
    const r = await db.rpc("repoint_trip_photo", { _old: PRIVATE_PREFIX + t.path, _new: PRIVATE_PREFIX + to });
    return !r.error && (r.data ?? 0) > 0;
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
  const refresh = new Set<string>();
  // What to do with each file is settled before anything moves: a file that an earlier, interrupted attempt left at its
  // new address is linked up instead of being moved again, and those link-ups go first.
  const plan: { t: Target; found: string | null }[] = [];
  const done = new Set<string>();
  for (const t of targets) {
    if (done.has(t.path) || fresh.has(t.path)) continue;
    done.add(t.path);
    if (!t.covered) { count(t, "held"); continue; }
    if (!earlierKnown) { count(t, "failed"); continue; }
    const candidates = [...new Set(earlier.filter((p) => p.old_path === t.path && p.new_path !== t.path).map((p) => p.new_path))];
    let found: string | null = null;
    let unsure = false;
    for (const candidate of candidates) {
      const there = await holds(candidate);
      if (there === null) { unsure = true; break; }
      if (there) { found = candidate; break; }
    }
    if (unsure) { count(t, "failed"); continue; }
    plan.push({ t, found });
  }
  plan.sort((a, b) => Number(!!b.found) - Number(!!a.found));
  for (const { t, found } of plan) {
    if (found) {
      const ok = await relink(t, found);
      await note(t, found, ok ? "moved" : "needs_attention", "retry");
      count(t, ok ? "moved" : "failed");
      if (ok) {
        t.shownIn.forEach((id) => refresh.add(id));
        // When the journey also lists that address itself, it still gets a new one below.
        if (!plan.some((x) => x.t.path === found)) fresh.add(found);
      }
      continue;
    }

    const target = rotatedPath(t.path, Date.now(), crypto.randomUUID().slice(0, 8));
    if (!target) { count(t, "failed"); await note(t, t.path, "failed"); continue; }
    // The intended address is written down before the file moves, so an interrupted attempt can always be finished.
    if (!(await note(t, target, "needs_attention"))) { count(t, "failed"); continue; }
    const moved = await db.storage.from(BUCKET).move(t.path, target);
    if (moved.error) { count(t, "failed"); await note(t, target, "failed"); continue; }
    if (!(await relink(t, target))) {
      const back = await db.storage.from(BUCKET).move(target, t.path);
      count(t, "failed");
      if (!back.error) await note(t, target, "failed");
      continue;
    }
    count(t, "moved");
    fresh.add(target);
    t.shownIn.forEach((id) => refresh.add(id));
    await note(t, target, "moved");
  }
  if (refresh.size > 0) {
    // Refreshes the documents and photos of travellers who have one of these journeys open.
    const { error } = await db.from("trip_clients").update({ synced_at: new Date().toISOString() }).in("trip_id", [...refresh]);
    if (error) console.error("travellers not refreshed after an address change", error.message);
  }
  return out;
}

export async function rotateForRequest(db: Db, r: RotationRequest): Promise<RotationResult> {
  const total = emptyResult();
  const trips = await journeysToRotate(db, r);
  if (!trips) return { ...total, failed: 1 };
  const fresh = new Set<string>();
  for (const tripId of trips) {
    const one = await rotateJourneyFiles(db, tripId, r.cause, fresh);
    for (const k of Object.keys(total) as (keyof RotationResult)[]) total[k] += one[k];
  }
  return total;
}
