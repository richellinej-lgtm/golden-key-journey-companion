import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { approvedOrigin } from "./invite-origin";

export const inviteClient = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ clientId: z.string().uuid(), origin: z.string().max(300).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Only administrators can invite clients.");
    const { data: client, error } = await context.supabase
      .from("clients")
      .select("id, email, full_name, user_id")
      .eq("id", data.clientId)
      .single();
    if (error || !client) throw new Error("Client not found.");
    if (client.user_id) return { ok: true, message: "This client already has an account." };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error: invErr } = await supabaseAdmin.auth.admin.inviteUserByEmail(client.email, {
      redirectTo: `${approvedOrigin(data.origin)}/reset-password`,
      data: { full_name: client.full_name },
    });
    if (invErr) {
      console.error(invErr);
      return { ok: false, message: "The invitation could not be sent. Please try again." };
    }
    await context.supabase.from("clients").update({ invited_at: new Date().toISOString(), invited_by: context.userId }).eq("id", client.id);
    return { ok: true, message: `Invitation sent to ${client.email}.` };
  });
