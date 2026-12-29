import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const Body = z.object({ request_id: z.string().uuid(), token: z.string().uuid() });

/**
 * Called by the database when a client sends an experience request (also from the Android app).
 * The call is accepted only with the one-time code the database wrote for that request, and it answers
 * with nothing about the request or the client.
 */
export const Route = createFileRoute("/api/public/request-acknowledgement")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try {
          parsed = Body.safeParse(JSON.parse(await request.text()));
        } catch {
          return new Response("Bad request", { status: 400 });
        }
        if (!parsed.success) return new Response("Bad request", { status: 400 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { acknowledgeRequestFromDatabase } = await import("@/lib/client-emails.server");
        const outcome = await acknowledgeRequestFromDatabase(supabaseAdmin, parsed.data.request_id, parsed.data.token);
        if (outcome === "refused") return new Response("Unauthorized", { status: 401 });
        return new Response("ok");
      },
    },
  },
});
