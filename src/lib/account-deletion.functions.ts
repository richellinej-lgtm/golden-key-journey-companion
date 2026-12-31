import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { KEEP_REASONS, type KeepReason } from "./account-deletion";
import { businessDay, type EmailOutcome } from "./client-emails";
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

    // Noted beforehand: who can view the journeys this client shares, so their documents get new addresses once the client is gone.
    const { rotateForRequest, snapshotViewers } = await import("./document-rotation.server");
    const { data: asked } = await context.supabase.from("account_deletion_requests").select("client_id").eq("id", data.requestId).maybeSingle();
    const scope = asked?.client_id ? { clientId: asked.client_id } : null;
    const before = scope ? await snapshotViewers(context.supabase, scope).catch(() => null) : null;

    const { data: result, error } = await context.supabase.rpc("complete_account_deletion", {
      _request_id: data.requestId,
      _delete_documents: data.deleteDocuments,
      ...(!data.deleteDocuments && data.keepReason ? { _keep_reason: data.keepReason } : {}),
    });
    if (error || !result) {
      console.error(error);
      return { ok: false, message: error?.message ?? "The deletion could not be completed.", confirmEmail: null, confirmation: "not_eligible" as EmailOutcome, confirmationReason: "" };
    }
    const done = result as Completion;
    const userId = done.user_id;
    if (!userId || userId === context.userId) return { ok: false, message: "The deletion could not be completed.", confirmEmail: null, confirmation: "not_eligible" as EmailOutcome, confirmationReason: "" };

    const paths = Array.isArray(done.storage_paths) ? done.storage_paths : [];
    let filesLeft = 0;
    if (paths.length) {
      const { error: fileErr } = await context.supabase.storage.from("trip-files").remove(paths);
      if (fileErr) {
        console.error(fileErr);
        filesLeft = paths.length;
      }
    }

    // A problem here is only logged and reported; it never undoes or holds up the deletion.
    let addressesLeft = 0;
    if (scope) {
      try {
        addressesLeft = (await rotateForRequest(context.supabase, { cause: "client_removed", scope, before })).failed;
      } catch (e) {
        console.error("document addresses not changed after account deletion", e);
        addressesLeft = 1;
      }
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // The address is read once, before the sign-in is removed, so the administrator can send the completion confirmation.
    const { data: login } = await supabaseAdmin.auth.admin.getUserById(userId);
    const confirmEmail = login.user?.email ?? null;
    const { error: authErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (authErr && authErr.status !== 404) {
      console.error(authErr);
      return { ok: false, message: "The client's details were removed, but the sign-in could not be removed. Use “Remove sign-in” to try again.", confirmEmail: null, confirmation: "not_eligible" as EmailOutcome, confirmationReason: "" };
    }
    await context.supabase.from("account_deletion_requests").update({ login_removed_at: new Date().toISOString() }).eq("id", data.requestId);

    // The confirmation goes out only now, after the deletion is complete, and only once per request.
    // The database has just reported the request completed, so a failed re-read never holds the email back:
    // the key lets the email service refuse a second copy. Whatever stops it is named for the administrator and logged.
    let confirmation: EmailOutcome = "not_eligible";
    let confirmationReason = "no_address";
    const { data: request, error: readErr } = await context.supabase.from("account_deletion_requests").select("status, handled_at, documents_kept_reason, confirmation_sent_at").eq("id", data.requestId).maybeSingle();
    if (readErr) console.error(`[client-email] deletion-confirmation ${data.requestId}: the request could not be re-read:`, readErr.message);
    if (!confirmEmail) {
      console.warn(`[client-email] deletion-confirmation ${data.requestId} not sent: the sign-in had no readable address`);
    } else if (request?.confirmation_sent_at) {
      confirmation = "already";
      confirmationReason = "already_recorded";
    } else {
      const keptReason = request?.documents_kept_reason ?? (done.documents_kept && !data.deleteDocuments ? data.keepReason : undefined);
      const { deliverWithReason } = await import("./client-emails.server");
      const result = await deliverWithReason("deletion-confirmation", confirmEmail, {
        key: `deletion-confirm-${data.requestId}`,
        essential: true,
        data: {
          completedOn: businessDay(request?.handled_at ?? Date.now()),
          ...(keptReason ? { keptReason } : {}),
        },
      });
      confirmation = result.outcome;
      confirmationReason = result.reason;
      if (confirmation === "sent") {
        await context.supabase.from("account_deletion_requests").update({ confirmation_sent_at: new Date().toISOString() }).eq("id", data.requestId);
      }
    }
    const sent = confirmation === "sent";

    const kept = done.outcome === "anonymised" ? " Invoices were kept without contact details." : "";
    const files = filesLeft ? ` ${filesLeft} stored file(s) could not be removed and need removing by hand.` : "";
    const docs = done.documents_kept ? ` ${done.documents_kept} private document(s) kept for the stated reason.` : "";
    const moved = addressesLeft ? " Documents on a shared journey could not be given new addresses; use “Try again” under Documents on that journey." : "";
    return { ok: true, message: `Account deleted and sign-in removed.${kept}${docs}${files}${moved}`, confirmEmail: sent || confirmation === "already" ? null : confirmEmail, confirmation, confirmationReason };
  });
