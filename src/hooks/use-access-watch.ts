import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { rotationMessage, type RotationCause, type RotationScope, type ViewerSnapshot, type WithdrawalCause } from "@/lib/document-rotation";
import { rotateDocumentAddresses, snapshotJourneyViewers } from "@/lib/document-rotation.functions";

/**
 * The one route for every administrator action that can take a journey away from a traveller.
 * `watch` notes who can view beforehand, makes the change, and afterwards gives the journey's documents and uploaded photos new
 * addresses when someone lost access. A problem with the documents is only reported; it never undoes the change.
 */
export function useAccessWatch() {
  const snapshot = useServerFn(snapshotJourneyViewers);
  const rotate = useServerFn(rotateDocumentAddresses);
  const qc = useQueryClient();
  const protect = async (cause: RotationCause, scope: RotationScope, before: ViewerSnapshot[] | null) => {
    try {
      const r = await rotate({ data: { cause, scope, before } });
      const m = rotationMessage(r);
      if (m) toast[m.tone](m.text);
      else if (cause === "retry") toast.message("No document or photo needed a new address.");
      if (r.moved || r.failed || r.photosMoved || r.photosFailed) {
        // A moved photo changes the journeys that show it, so open lists and editors reload with the new address.
        await Promise.all([qc.invalidateQueries({ queryKey: ["trip"] }), qc.invalidateQueries({ queryKey: ["trips"] }), qc.invalidateQueries({ queryKey: ["admin", "doc-moves"] })]);
      }
    } catch {
      toast.error(cause === "retry" ? "The documents and photos could not be given new addresses. Please try again." : "The change was saved, but the documents and photos could not be given new addresses.");
    }
  };
  return {
    watch: async <T,>(cause: WithdrawalCause, scope: RotationScope, change: () => Promise<T>): Promise<T> => {
      // When this reading fails the change still goes ahead, and the documents move to be safe.
      const before = await snapshot({ data: scope }).catch(() => null);
      const out = await change();
      void protect(cause, scope, before);
      return out;
    },
    retry: (tripId: string) => protect("retry", { tripId }, null),
  };
}
