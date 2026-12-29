import type { DueItem } from "../../timed-emails.server";

/** Server work of the daily journey-email check. Kept here so the workflow file holds only its durable steps. */
export async function findDueToday(onlyTripId: string | undefined): Promise<DueItem[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { findDue } = await import("../../timed-emails.server");
  return findDue(supabaseAdmin, onlyTripId);
}

export async function sendOne(item: DueItem): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { sendTimed } = await import("../../timed-emails.server");
  return sendTimed(supabaseAdmin, item);
}
