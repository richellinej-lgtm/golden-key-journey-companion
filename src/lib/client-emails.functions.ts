import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const tripInput = (d: unknown) => z.object({ tripId: z.string().uuid() }).parse(d);

/** Client: welcome email for the caller's own, newly activated account. */
export const sendWelcomeEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { sendWelcome } = await import("./client-emails.server");
    return { outcome: await sendWelcome(supabaseAdmin, context.userId) };
  });

/** Client: acknowledgement of the caller's own request, just sent. */
export const acknowledgeExperienceRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ requestId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { acknowledgeRequest } = await import("./client-emails.server");
    return { outcome: await acknowledgeRequest(context.supabase, supabaseAdmin, context.userId, data.requestId) };
  });

/** Administrator: confirmation of a payment just recorded, then the access email if that payment opened the journey. */
export const sendPaymentEmails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ receiptId: z.string().uuid(), payerClientId: z.string().uuid().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const emails = await import("./client-emails.server");
    await emails.assertAdmin(context.supabase, context.userId);
    const { tripId, result } = await emails.sendPaymentConfirmation(context.supabase, supabaseAdmin, context.userId, data);
    const access = tripId ? await emails.sendAccessEmails(context.supabase, supabaseAdmin, tripId) : [];
    return { payment: result, access };
  });

/** Administrator: after publishing, assigning or granting, tells travellers whose access has just opened. */
export const sendAccessEmailsForTrip = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(tripInput)
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const emails = await import("./client-emails.server");
    await emails.assertAdmin(context.supabase, context.userId);
    return { access: await emails.sendAccessEmails(context.supabase, supabaseAdmin, data.tripId) };
  });

/** Administrator: who an itinerary update would go to. */
export const getItineraryAudience = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(tripInput)
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const emails = await import("./client-emails.server");
    await emails.assertAdmin(context.supabase, context.userId);
    return emails.itineraryAudience(context.supabase, supabaseAdmin, data.tripId);
  });

/** Administrator: sends the itinerary update the administrator has just confirmed. */
export const notifyItineraryUpdate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(tripInput)
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const emails = await import("./client-emails.server");
    await emails.assertAdmin(context.supabase, context.userId);
    return emails.sendItineraryUpdate(context.supabase, supabaseAdmin, data.tripId);
  });

/** Administrator: recent delivery activity. */
export const listClientEmails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const emails = await import("./client-emails.server");
    await emails.assertAdmin(context.supabase, context.userId);
    return emails.recentEmailEvents();
  });

/** Administrator: which scheduled journey emails fall due in the next two weeks, and who is left out and why. Read-only. */
export const listUpcomingTimedEmails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const emails = await import("./client-emails.server");
    const timed = await import("./timed-emails.server");
    await emails.assertAdmin(context.supabase, context.userId);
    return timed.upcomingTimed(supabaseAdmin);
  });
