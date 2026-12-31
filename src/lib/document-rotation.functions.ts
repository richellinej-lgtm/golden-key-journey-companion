import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { rotateForRequest, snapshotViewers } from "./document-rotation.server";

const id = z.string().uuid();
const scope = z.union([z.object({ tripId: id }).strict(), z.object({ clientId: id }).strict()]);
const request = z
  .object({
    cause: z.enum(["revoked", "account_off", "unpublished", "payment_voided", "traveller_removed", "payment_rule", "invoice_changed", "client_removed", "retry"]),
    scope,
    before: z.array(z.object({ tripId: id, viewers: z.array(id).max(500).nullable() })).max(500).nullable(),
  })
  .refine((r) => r.cause !== "retry" || ("tripId" in r.scope && r.before === null), "Trying again needs one journey.");

/** Who can view the journeys in scope right now. Called just before a change that can withdraw access. */
export const snapshotJourneyViewers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => scope.parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Only administrators can change document addresses.");
    const snapshot = await snapshotViewers(context.supabase, data);
    if (!snapshot) throw new Error("The journeys could not be read.");
    return snapshot;
  });

/** Called after the change. Runs as the signed-in administrator, so the database rules still apply. */
export const rotateDocumentAddresses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => request.parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Only administrators can change document addresses.");
    return rotateForRequest(context.supabase, data);
  });
