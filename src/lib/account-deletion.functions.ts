import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { format } from "date-fns";
import { KEEP_REASONS, type KeepReason } from "./account-deletion";
import type { EmailOutcome } from "./client-emails";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Completion = { user_id?: string; storage_paths?: string[]; outcome?: string; documents_kept?: number };
const KEEP_KEYS = Object.keys(KEEP_REASONS) as [KeepReason, ...KeepReason[]];

/** Administrator-only: completes a client's deletion request and removes their sign-in. */
export const completeAccountDeletion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ requestId: z.string().uuid(), deleteDocuments: z.boolean(), keepReason: z.enum(KEEP_KEYS).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Only administrators can complete an account deletion.");

    const { data: result, error } = await context.supabase.rpc("complete_account_deletion", {
      _request_id: data.requestId,
      _delete_documents: data.deleteDocuments,
      ...(!data.deleteDocuments && data.keepReason ? { _keep_reason: data.keepReason } : {}),
    });
    if (error || !result) {
      console.error(error);
      return { ok: false, message: error?.message ?? "The deletion could not be completed.", confirmEmail: null, confirmation: "not_eligible" as EmailOutcome };
    }
    const done = result as Completion;
    const userId = done.user_id;
    if (!userId || userId === context.userId) return { ok: false, message: "The deletion could not be completed.", confirmEmail: null, confirmation: "not_eligible" as EmailOutcome };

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
    // The address is read once, before the sign-in is removed, so the administrator can send the completion confirmation.
    const { data: login } = await supabaseAdmin.auth.admin.getUserById(userId);
    const confirmEmail = login.user?.email ?? null;
    const { error: authErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (authErr && authErr.status !== 404) {
      console.error(authErr);
      return { ok: false, message: "The client's details were removed, but the sign-in could not be removed. Use “Remove sign-in” to try again.", confirmEmail: null, confirmation: "not_eligible" as EmailOutcome };
    }
    await context.supabase.from("account_deletion_requests").update({ login_removed_at: new Date().toISOString() }).eq("id", data.requestId);

    // The confirmation goes out only now, after the deletion is complete, and only once per request.
    // If it cannot be sent automatically, the administrator still gets the address for the manual confirmation.
    let confirmation: EmailOutcome = "not_eligible";
    const { data: request } = await context.supabase.from("account_deletion_requests").select("status, handled_at, documents_kept_reason, confirmation_sent_at").eq("id", data.requestId).maybeSingle();
    if (confirmEmail && request?.status === "completed" && !request.confirmation_sent_at) {
      const { deliver } = await import("./client-emails.server");
      confirmation = await deliver("deletion-confirmation", confirmEmail, {
        key: `deletion-confirm-${data.requestId}`,
        essential: true,
        data: {
          completedOn: format(new Date(request.handled_at ?? Date.now()), "d MMMM yyyy"),
          ...(request.documents_kept_reason ? { keptReason: request.documents_kept_reason } : {}),
        },
      });
      if (confirmation === "sent") {
        await context.supabase.from("account_deletion_requests").update({ confirmation_sent_at: new Date().toISOString() }).eq("id", data.requestId);
      }
    }
    const sent = confirmation === "sent";

    const kept = done.outcome === "anonymised" ? " Invoices were kept without contact details." : "";
    const files = filesLeft ? ` ${filesLeft} stored file(s) could not be removed and need removing by hand.` : "";
    const docs = done.documents_kept ? ` ${done.documents_kept} private document(s) kept for the stated reason.` : "";
    return { ok: true, message: `Account deleted and sign-in removed.${kept}${docs}${files}`, confirmEmail: sent ? null : confirmEmail, confirmation };
  });
