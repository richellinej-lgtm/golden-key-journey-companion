import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Completion = { user_id?: string; storage_paths?: string[]; outcome?: string };

/** Administrator-only: completes a client's deletion request and removes their sign-in. */
export const completeAccountDeletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ requestId: z.string().uuid(), deleteDocuments: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Only administrators can complete an account deletion.");

    const { data: result, error } = await context.supabase.rpc("complete_account_deletion", {
      _request_id: data.requestId,
      _delete_documents: data.deleteDocuments,
    });
    if (error || !result) {
      console.error(error);
      return { ok: false, message: error?.message ?? "The deletion could not be completed." };
    }
    const done = result as Completion;
    const userId = done.user_id;
    if (!userId || userId === context.userId) return { ok: false, message: "The deletion could not be completed." };

    const paths = Array.isArray(done.storage_paths) ? done.storage_paths : [];
    let filesLeft = 0;
    if (paths.length) {
      const { error: fileErr } = await context.supabase.storage.from("trip-files").remove(paths);
      if (fileErr) {
        console.error(fileErr);
        filesLeft = paths.length;
      }
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: authErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (authErr && authErr.status !== 404) {
      console.error(authErr);
      return { ok: false, message: "The client's details were removed, but the sign-in could not be removed. Use “Remove sign-in” to try again." };
    }
    await context.supabase.from("account_deletion_requests").update({ login_removed_at: new Date().toISOString() }).eq("id", data.requestId);

    const kept = done.outcome === "anonymised" ? " Invoices were kept without contact details." : "";
    const files = filesLeft ? ` ${filesLeft} stored file(s) could not be removed and need removing by hand.` : "";
    return { ok: true, message: `Account deleted and sign-in removed.${kept}${files}` };
  });
