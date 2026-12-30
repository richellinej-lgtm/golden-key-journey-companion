import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { rotateForRequest } from "./document-rotation.server";

const id = z.string().uuid();
const request = z.discriminatedUnion("cause", [
  z.object({ cause: z.literal("revoked"), tripId: id, clientId: id }),
  z.object({ cause: z.literal("account_off"), clientId: id }),
  z.object({ cause: z.literal("unpublished"), tripId: id }),
  z.object({ cause: z.literal("retry"), tripId: id }),
  z.object({ cause: z.literal("payment_voided"), receiptId: id }),
]);

/** Called after access has been withdrawn. Runs as the signed-in administrator, so the database rules still apply. */
export const rotateDocumentAddresses = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => request.parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Only administrators can change document addresses.");
    return rotateForRequest(context.supabase, data);
  });
