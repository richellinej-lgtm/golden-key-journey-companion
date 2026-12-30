import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

const TABLES = ["trips", "itinerary_items", "trip_documents", "payments", "trip_clients", "clients", "client_sync"] as const;
const KEYS = [["trips"], ["trip"], ["locked-trips"], ["me"]];

/** Refetches journey data when an administrator changes it. Row-level security decides which changes arrive. */
export function useLiveJourneys() {
  const queryClient = useQueryClient();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ring = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        for (const queryKey of KEYS) void queryClient.invalidateQueries({ queryKey });
      }, 400);
    };
    let channel = supabase.channel(`journeys-${Math.random().toString(36).slice(2)}`);
    for (const table of TABLES) {
      // Events are only a refetch signal; nothing is rendered from their payload (DELETE events are not access-filtered).
      channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, ring);
    }
    channel.subscribe();
    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);
}
