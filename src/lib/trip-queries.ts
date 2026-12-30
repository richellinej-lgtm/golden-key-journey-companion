import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const myTripsQuery = queryOptions({
  queryKey: ["trips", "mine"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("trips")
      .select("*")
      .eq("is_template", false)
      .eq("status", "published")
      .order("start_date", { ascending: true });
    if (error) throw error;
    return data;
  },
});

export const tripDetailQuery = (id: string) =>
  queryOptions({
    queryKey: ["trip", id],
    queryFn: async () => {
      const [trip, items, payments, docs] = await Promise.all([
        supabase.from("trips").select("*").eq("id", id).maybeSingle(),
        supabase.from("itinerary_items").select("*").eq("trip_id", id),
        supabase.from("payments").select("*").eq("trip_id", id).order("due_date"),
        supabase.from("trip_documents").select("*").eq("trip_id", id).order("created_at"),
      ]);
      if (trip.error) throw trip.error;
      return {
        trip: trip.data,
        items: items.data ?? [],
        payments: payments.data ?? [],
        docs: docs.data ?? [],
      };
    },
  });

export const experiencesQuery = queryOptions({
  queryKey: ["experiences"],
  queryFn: async () => {
    const { data, error } = await supabase.from("experiences").select("*").order("destination");
    if (error) throw error;
    return data;
  },
});

/** Opens a document through a 60-second link. A document's address can change, so a refused address is looked up again once. */
export async function openDocument(path: string, documentId?: string) {
  let link = await supabase.storage.from("trip-files").createSignedUrl(path, 60);
  if (link.error && documentId) {
    const { data: doc } = await supabase.from("trip_documents").select("storage_path").eq("id", documentId).maybeSingle();
    if (doc && doc.storage_path !== path) link = await supabase.storage.from("trip-files").createSignedUrl(doc.storage_path, 60);
  }
  if (link.error) throw link.error;
  window.open(link.data.signedUrl, "_blank", "noopener");
}

/** Journeys assigned to the signed-in client that are still locked until a deposit is verified. */
export const lockedTripsQuery = queryOptions({
  queryKey: ["locked-trips"],
  queryFn: async () => {
    const { data, error } = await supabase.rpc("my_locked_trips");
    if (error) throw error;
    return data ?? [];
  },
});
