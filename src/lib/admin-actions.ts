import { supabase } from "@/integrations/supabase/client";
import type { Trip } from "./trip-utils";

/** Copies a trip and its itinerary (not payments, documents or client assignments). */
export async function duplicateTrip(id: string, opts: { asTemplate?: boolean; title?: string } = {}) {
  const { data: src, error } = await supabase.from("trips").select("*").eq("id", id).single();
  if (error) throw error;
  const { id: _id, created_at: _c, updated_at: _u, ...rest } = src as Trip;
  const { data: copy, error: e2 } = await supabase
    .from("trips")
    .insert({
      ...rest,
      title: opts.title ?? `${src.title} (copy)`,
      status: "draft",
      is_template: opts.asTemplate ?? false,
    })
    .select()
    .single();
  if (e2) throw e2;
  const { data: items } = await supabase.from("itinerary_items").select("*").eq("trip_id", id);
  if (items?.length) {
    const rows = items.map(({ id: _i, created_at: _ca, trip_id: _t, ...it }) => ({ ...it, trip_id: copy.id }));
    const { error: e3 } = await supabase.from("itinerary_items").insert(rows);
    if (e3) throw e3;
  }
  return copy;
}

export async function uploadTripFile(tripId: string, file: File, folder: "docs" | "photos") {
  const safe = file.name.replace(/[^\w.\-]+/g, "_");
  const path = `${tripId}/${folder}/${Date.now()}-${safe}`;
  const { error } = await supabase.storage.from("trip-files").upload(path, file, { upsert: false });
  if (error) throw error;
  return path;
}
