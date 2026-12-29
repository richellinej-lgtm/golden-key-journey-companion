import { format, parseISO } from "date-fns";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { BRAND } from "./email-templates/layout";
import { businessToday, mayDeliver, type EmailOutcome } from "./client-emails";
import { TIMED_EMAIL_TEST_SCOPE, scheduledTestRecipientAllowed } from "./timed-email-test-scope";
import { deliverWithReason, note, signInEmail } from "./client-emails.server";
import {
  TIMED_KINDS, TIMED_TEMPLATE, UPCOMING_DAYS, addDays, destinationLine, journeySendsTimedEmails, timedDueOn, timedDueToday, timedMayReach,
  travellerExclusion, whatsappContact, type TimedKind,
} from "./timed-emails";

/**
 * Server-only. The four scheduled journey emails: who is due today, and sending one of them.
 * Nothing is queued in advance: both functions read the journey as it is at that moment, so a changed date,
 * an unpublished journey or a revoked traveller simply stops qualifying. `admin` is the service client.
 */
type Db = SupabaseClient<Database>;
export type DueItem = { id: string; tripId: string; clientId: string; kind: TimedKind };

const TRIP_FIELDS = "id, title, destination, country, start_date, end_date, status, is_template, is_test, concierge_name, concierge_whatsapp";
const day = (iso: string) => format(parseISO(iso), "d MMMM yyyy");
function journeyDates(start: string | null, end: string | null): string | undefined {
  if (!start) return undefined;
  if (!end || end === start) return day(start);
  const a = parseISO(start);
  const b = parseISO(end);
  const sameMonth = a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
  return `${format(a, sameMonth ? "d" : a.getFullYear() === b.getFullYear() ? "d MMMM" : "d MMMM yyyy")} – ${format(b, "d MMMM yyyy")}`;
}

type Traveller = { clientId: string; name: string; userId: string | null; excluded: string | null };

/** Every traveller of a journey, with the reason they do not qualify. The deposit is judged by the database's own rule. */
async function travellers(admin: Db, tripId: string): Promise<Traveller[]> {
  const { data: rows, error } = await admin
    .from("trip_clients")
    .select("client_id, access_status, clients!inner(full_name, user_id, access_enabled)")
    .eq("trip_id", tripId)
    .order("client_id");
  if (error) throw new Error(`travellers could not be read: ${error.message}`);
  const out: Traveller[] = [];
  for (const row of rows ?? []) {
    const c = row.clients;
    const base = { linked: !!c.user_id, enabled: c.access_enabled, status: row.access_status };
    let depositMet = false;
    // The deposit is only asked about when nothing else already rules the traveller out.
    if (row.access_status === "auto" && travellerExclusion({ ...base, depositMet: true }) === null) {
      const { data } = await admin.rpc("deposit_met", { _trip_id: tripId, _client_id: row.client_id });
      depositMet = data === true;
    }
    out.push({ clientId: row.client_id, name: c.full_name, userId: c.user_id, excluded: travellerExclusion({ ...base, depositMet }) });
  }
  return out;
}

/** The emails that belong to today. Optionally limited to one journey, for a test run. */
export async function findDue(admin: Db, onlyTripId?: string, now: Date = new Date()): Promise<DueItem[]> {
  if (onlyTripId && !TIMED_EMAIL_TEST_SCOPE.tripIds.some((id) => id === onlyTripId)) return [];
  const today = businessToday(now);
  const starts = [today, addDays(today, 1), addDays(today, 7)].filter((d): d is string => d !== null);
  let query = admin
    .from("trips")
    .select("id, start_date, end_date, status, is_template")
    .eq("status", "published")
    .eq("is_template", false)
    .eq("is_test", true)
    .in("id", [...TIMED_EMAIL_TEST_SCOPE.tripIds])
    .or(`start_date.in.(${starts.join(",")}),end_date.eq.${addDays(today, -1)}`)
    .order("id");
  if (onlyTripId) query = query.eq("id", onlyTripId);
  const { data: trips, error } = await query;
  if (error) throw new Error(`journeys could not be read: ${error.message}`);
  const items: DueItem[] = [];
  for (const trip of trips ?? []) {
    const kinds = timedDueToday(today, trip.start_date, trip.end_date);
    if (!kinds.length) continue;
    const { data: marks, error: markError } = await admin.from("timed_email_markers").select("client_id, kind, outcome").eq("trip_id", trip.id);
    if (markError) throw new Error(`sending records could not be read: ${markError.message}`);
    const done = new Set((marks ?? []).filter((m) => m.outcome === "sent" || m.outcome === null).map((m) => `${m.kind}-${m.client_id}`));
    for (const t of await travellers(admin, trip.id)) {
      if (t.excluded || !scheduledTestRecipientAllowed(trip.id, t.clientId)) continue;
      for (const kind of kinds) {
        if (!done.has(`${kind}-${t.clientId}`)) items.push({ id: `${kind}-${trip.id}-${t.clientId}`, tripId: trip.id, clientId: t.clientId, kind });
      }
    }
  }
  return items;
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Sends one scheduled email, or says why not. Never throws.
 * Everything is checked again at this moment: the journey, today's date, the traveller's access. The once-only record
 * is claimed before sending; a failed send releases it, and because an email belongs to one day only, it is not sent later.
 */
export async function sendTimed(admin: Db, item: DueItem, now: Date = new Date(), waitMs: number = 60_000): Promise<EmailOutcome> {
  // Refuse all other records before even reading the shared database or creating an email notice.
  if (!scheduledTestRecipientAllowed(item.tripId, item.clientId)) return "not_eligible";
  try {
    const today = businessToday(now);
    const { data: trip } = await admin.from("trips").select(TRIP_FIELDS).eq("id", item.tripId).maybeSingle();
    if (!trip || !trip.is_test || !journeySendsTimedEmails({ status: trip.status, isTemplate: trip.is_template })) return "not_eligible";
    if (timedDueOn(item.kind, trip.start_date, trip.end_date) !== today) return "not_eligible";
    const t = (await travellers(admin, trip.id)).find((x) => x.clientId === item.clientId);
    if (!t || t.excluded || !t.userId) return "not_eligible";
    const to = await signInEmail(admin, t.userId);
    if (!to || !timedMayReach(trip.is_test, to)) return "not_eligible";
    const template = TIMED_TEMPLATE[item.kind];
    if (!mayDeliver(template, to)) {
      await note(admin, item.kind, "test_mode", t.clientId, trip.id);
      return "test_mode";
    }

    const mine = { trip_id: trip.id, client_id: t.clientId, kind: item.kind };
    const { error: claimError } = await admin.from("timed_email_markers").insert({ ...mine, due_on: today });
    if (claimError) {
      if (claimError.code === "23505") return "already";
      console.error(`[client-email] ${item.id} could not be claimed:`, claimError.message);
      return "failed";
    }
    const contact = whatsappContact(trip.concierge_whatsapp);
    const destination = destinationLine(trip.destination, trip.country);
    const dates = journeyDates(trip.start_date, trip.end_date);
    const opts = {
      key: `timed-${item.kind}-${trip.id}-${t.clientId}`,
      data: {
        name: t.name,
        journey: trip.title,
        ...(destination ? { destination } : {}),
        ...(dates ? { dates } : {}),
        ...(trip.start_date ? { startDate: day(trip.start_date) } : {}),
        ...(trip.concierge_name ? { conciergeName: trip.concierge_name } : {}),
        ...(contact ? { whatsappUrl: contact.url, whatsappLabel: contact.label } : {}),
        journeyUrl: `${BRAND.portal}/trips/${trip.id}`,
      },
    };
    let result = await deliverWithReason(template, to, opts);
    // When the email service is limiting sends, wait once and try once more; the key prevents a second copy.
    if (result.outcome === "failed" && result.reason.startsWith("429")) {
      await pause(waitMs);
      result = await deliverWithReason(template, to, opts);
    }
    const match = admin.from("timed_email_markers");
    if (result.outcome !== "sent") {
      const { error } = await match.delete().eq("trip_id", mine.trip_id).eq("client_id", mine.client_id).eq("kind", mine.kind);
      if (error) throw new Error(`unsent email claim could not be released: ${error.message}`);
    } else {
      await match.update({ outcome: result.outcome }).eq("trip_id", mine.trip_id).eq("client_id", mine.client_id).eq("kind", mine.kind);
    }
    await note(admin, item.kind, result.outcome, t.clientId, trip.id);
    return result.outcome;
  } catch (error) {
    console.error(`[client-email] ${item.id} failed:`, error instanceof Error ? error.message : error);
    return "failed";
  }
}

export type UpcomingRow = { dueOn: string; kind: TimedKind; journey: string; traveller: string; status: "due" | "sent" | "excluded"; detail: string | null };

/** The administrator's read-only look ahead: who is due which email in the coming days, and who is left out and why. No addresses. */
export async function upcomingTimed(admin: Db, now: Date = new Date()): Promise<{ today: string; rows: UpcomingRow[] }> {
  const today = businessToday(now);
  const last = addDays(today, UPCOMING_DAYS) ?? today;
  const { data: trips, error } = await admin
    .from("trips")
    .select("id, title, start_date, end_date, status, is_template, is_test")
    .eq("is_template", false)
    .neq("status", "archived")
    .or(`and(start_date.gte.${today},start_date.lte.${addDays(last, 7)}),and(end_date.gte.${addDays(today, -1)},end_date.lte.${last})`)
    .order("start_date")
    .order("id")
    .limit(200);
  if (error) throw new Error("Upcoming emails could not be loaded.");
  const rows: UpcomingRow[] = [];
  for (const trip of trips ?? []) {
    const due = TIMED_KINDS.map((kind) => ({ kind, dueOn: timedDueOn(kind, trip.start_date, trip.end_date) })).filter(
      (d): d is { kind: TimedKind; dueOn: string } => d.dueOn !== null && d.dueOn >= today && d.dueOn <= last,
    );
    if (!due.length) continue;
    const { data: marks } = await admin.from("timed_email_markers").select("client_id, kind, outcome").eq("trip_id", trip.id);
    const people = await travellers(admin, trip.id);
    const journeyReason = !journeySendsTimedEmails({ status: trip.status, isTemplate: trip.is_template })
      ? "Journey is not published"
      : trip.is_test
        ? "Fictional test journey: approved test addresses only"
        : null;
    for (const d of due) {
      for (const t of people) {
        const mark = (marks ?? []).find((m) => m.client_id === t.clientId && m.kind === d.kind && m.outcome === "sent");
        const reason = journeyReason ?? t.excluded;
        rows.push({
          dueOn: d.dueOn,
          kind: d.kind,
          journey: trip.title,
          traveller: t.name,
          status: mark ? "sent" : reason ? "excluded" : "due",
          detail: mark ? (mark.outcome === "sent" ? "Already sent" : "Already handled (not sent)") : reason,
        });
      }
    }
  }
  rows.sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.journey.localeCompare(b.journey) || a.traveller.localeCompare(b.traveller) || a.kind.localeCompare(b.kind));
  return { today, rows };
}
