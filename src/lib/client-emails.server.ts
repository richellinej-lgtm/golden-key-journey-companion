import { format, parseISO } from "date-fns";
import { EmailAPIError, listEmailLogs } from "@lovable.dev/email-js";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { sendTemplateEmail } from "./email-templates/send-email";
import { BRAND } from "./email-templates/layout";
import {
  accessOpen, isRecent, itineraryCooldownLeft, latestNotified, mayDeliver, mayEmail, paymentRecipient, shouldNote, verifiedPaymentAddress,
  type EmailKind, type EmailOutcome, type EmailResult,
} from "./client-emails";

/**
 * Server-only. Every automated client email leaves through deliver().
 * `db` acts as the signed-in caller (row-level security applies); `admin` is the service client, used only
 * to read a verified sign-in address, to ask the database whether a deposit is met, and to mark a welcome as handled.
 */
type Db = SupabaseClient<Database>;

const day = (iso: string) => format(parseISO(iso), "d MMMM yyyy");
const money = (n: number, currency: string) => `${currency} ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
function journeyDates(start: string | null, end: string | null): string | undefined {
  if (!start) return undefined;
  if (!end || end === start) return day(start);
  const a = parseISO(start);
  const b = parseISO(end);
  const sameMonth = a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
  return `${format(a, sameMonth ? "d" : a.getFullYear() === b.getFullYear() ? "d MMMM" : "d MMMM yyyy")} – ${format(b, "d MMMM yyyy")}`;
}

/**
 * Sends one email, or says why not. Never throws: an email problem must not undo the action behind it.
 * Every email that does not leave writes one line to the server log (template, key and reason, never the address),
 * so a missing email can always be traced.
 */
export async function deliverWithReason(
  template: string,
  to: string | null,
  opts: { data: Record<string, unknown>; key: string; essential?: boolean },
): Promise<{ outcome: EmailOutcome; reason: string }> {
  const skipped = (outcome: EmailOutcome, reason: string) => {
    console.warn(`[client-email] ${template} ${opts.key} not sent: ${outcome} (${reason})`);
    return { outcome, reason };
  };
  if (!to) return skipped("not_eligible", "no_address");
  if (!mayEmail(to, false)) return skipped("not_eligible", "address_not_usable");
  if (!mayDeliver(template, to)) return skipped("test_mode", "email_not_switched_on");
  const send = () =>
    sendTemplateEmail(template, to, { templateData: opts.data, idempotencyKey: opts.key, ...(opts.essential ? { essential: true } : {}) });
  try {
    let result;
    try {
      result = await send();
    } catch (error) {
      // One repeat for a passing fault; the key makes sure it cannot become a second email.
      if (!(error instanceof EmailAPIError) || !error.retryable || error.status === 429) throw error;
      result = await send();
    }
    if (result.sent) return { outcome: "sent", reason: "accepted" };
    return result.reason === "recipient_suppressed" ? skipped("suppressed", "recipient_suppressed") : skipped("failed", `not_accepted_${result.reason}`);
  } catch (error) {
    const reason = error instanceof EmailAPIError ? `${error.status} ${error.code ?? "no_code"}` : error instanceof Error ? error.name : "unknown_error";
    console.error(`[client-email] ${template} ${opts.key} failed:`, error instanceof EmailAPIError ? `${error.status} ${error.code ?? ""}` : error);
    return { outcome: "failed", reason };
  }
}

export async function deliver(
  template: string,
  to: string | null,
  opts: { data: Record<string, unknown>; key: string; essential?: boolean },
): Promise<EmailOutcome> {
  return (await deliverWithReason(template, to, opts)).outcome;
}

/** Writes down an email that was not sent, for the administrator's Email activity screen. No address or content is stored. */
export async function note(admin: Db, kind: EmailKind, outcome: EmailOutcome, clientId: string, tripId: string | null = null): Promise<void> {
  if (!shouldNote(kind, outcome)) return;
  const { error } = await admin.from("client_email_notices").insert({ kind, outcome, client_id: clientId, trip_id: tripId });
  if (error) console.error(`[client-email] could not record a ${kind} notice:`, error.message);
}

export async function assertAdmin(db: Db, userId: string): Promise<void> {
  const { data } = await db.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!data) throw new Error("Only administrators can do this.");
}

/** The verified address an account signs in with. */
export async function signInEmail(admin: Db, userId: string): Promise<string | null> {
  const { data } = await admin.auth.admin.getUserById(userId);
  const u = data.user;
  return u?.email && u.email_confirmed_at ? u.email : null;
}

/** Welcome: once per client, for the signed-in client only. A skipped welcome counts as handled, so nobody is welcomed late. */
export async function sendWelcome(admin: Db, userId: string): Promise<EmailOutcome> {
  const { data: c } = await admin.from("clients").select("id, full_name, access_enabled, welcome_email_at").eq("user_id", userId).maybeSingle();
  if (!c || !c.access_enabled) return "not_eligible";
  if (c.welcome_email_at) return "already";
  const to = await signInEmail(admin, userId);
  if (!to) return "not_eligible";
  const { data: claimed } = await admin.from("clients").update({ welcome_email_at: new Date().toISOString() }).eq("id", c.id).is("welcome_email_at", null).select("id");
  if (!claimed?.length) return "already";
  const outcome = await deliver("welcome", to, { data: { name: c.full_name }, key: `welcome-${c.id}` });
  if (outcome === "failed") await admin.from("clients").update({ welcome_email_at: null }).eq("id", c.id);
  await note(admin, "welcome", outcome, c.id);
  return outcome;
}

/**
 * Request acknowledgement: only at the moment the request is sent, and only once, whichever app sent it.
 * The website passes the signed-in client (userId) and reads as that client; the database notification passes null
 * and reads with the service client, after its one-time code was checked.
 * Requests that existed before this was installed have no once-only record and are never acknowledged.
 */
export async function acknowledgeRequest(db: Db, admin: Db, userId: string | null, requestId: string): Promise<EmailOutcome> {
  const { data: r } = await db
    .from("experience_requests")
    .select("id, user_id, trip_id, created_at, preferred_date, guests, experiences(title), trips(title)")
    .eq("id", requestId)
    .maybeSingle();
  if (!r || (userId !== null && r.user_id !== userId) || !isRecent(r.created_at)) return "not_eligible";
  const { data: c } = await db.from("clients").select("id, full_name, access_enabled").eq("user_id", r.user_id).maybeSingle();
  if (!c || !c.access_enabled) return "not_eligible";
  const { data: claimed } = await admin.from("request_acknowledgements").update({ claimed_at: new Date().toISOString() }).eq("request_id", r.id).is("claimed_at", null).select("request_id");
  if (!claimed?.length) return "already";
  const outcome = await deliver("request-acknowledgement", await signInEmail(admin, r.user_id), {
    key: `request-ack-${r.id}`,
    data: {
      name: c.full_name,
      ...(r.experiences?.title ? { experience: r.experiences.title } : {}),
      ...(r.preferred_date ? { preferredDate: day(r.preferred_date) } : {}),
      ...(r.guests ? { guests: String(r.guests) } : {}),
      ...(r.trips?.title ? { journey: r.trips.title } : {}),
    },
  });
  await note(admin, "request", outcome, c.id, r.trip_id);
  return outcome;
}

/** The database's notification of a new request: accepted only with the one-time code the database wrote for that request. */
export async function acknowledgeRequestFromDatabase(admin: Db, requestId: string, token: string): Promise<"refused" | EmailOutcome> {
  const { data: m } = await admin.from("request_acknowledgements").select("token").eq("request_id", requestId).maybeSingle();
  if (!m || m.token !== token) return "refused";
  return acknowledgeRequest(admin, admin, null, requestId);
}

/**
 * Payment confirmation: only for a payment the calling administrator has just recorded, only to the invoice's client
 * or the chosen payer, and only to that client's own verified sign-in address. A client without an activated account
 * gets no email; the administrator is told and the case is listed under Email activity.
 */
export async function sendPaymentConfirmation(
  db: Db,
  admin: Db,
  callerId: string | null,
  input: { receiptId: string; payerClientId?: string | undefined },
): Promise<{ tripId: string | null; result: EmailResult }> {
  const none = (outcome: EmailOutcome, tripId: string | null = null) => ({ tripId, result: { name: "the payer", outcome } });
  const { data: r } = await db
    .from("payment_receipts")
    .select("id, amount, received_on, reference, verified_at, verified_by, voided_at, payments!inner(trip_id, client_id, description, amount, amount_paid, currency, trips!inner(title))")
    .eq("id", input.receiptId)
    .maybeSingle();
  if (!r) return none("not_eligible");
  const invoice = r.payments;
  if (r.voided_at || !isRecent(r.verified_at) || (callerId !== null && r.verified_by !== callerId)) return none("not_eligible", invoice.trip_id);
  const { data: travellers } = await db.from("trip_clients").select("client_id").eq("trip_id", invoice.trip_id);
  const recipientId = paymentRecipient(invoice.client_id, input.payerClientId, (travellers ?? []).map((t) => t.client_id));
  if (!recipientId) return none("no_recipient", invoice.trip_id);
  const { data: c } = await db.from("clients").select("id, full_name, user_id, access_enabled").eq("id", recipientId).maybeSingle();
  if (!c || !c.access_enabled) return none("not_eligible", invoice.trip_id);
  let account: { email: string | null | undefined; confirmedAt: string | null | undefined } | null = null;
  if (c.user_id) {
    const { data: found } = await admin.auth.admin.getUserById(c.user_id);
    if (found.user) account = { email: found.user.email, confirmedAt: found.user.email_confirmed_at };
  }
  const to = verifiedPaymentAddress(account, r.verified_at);
  if (!to) {
    console.warn(`[client-email] payment-confirmation payment-confirm-${r.id} not sent: unverified (no_verified_address)`);
    await note(admin, "payment", "unverified", c.id, invoice.trip_id);
    return { tripId: invoice.trip_id, result: { name: c.full_name, outcome: "unverified" } };
  }
  const outcome = await deliver("payment-confirmation", to, {
    key: `payment-confirm-${r.id}`,
    essential: true,
    data: {
      name: c.full_name,
      amount: money(Number(r.amount), invoice.currency),
      invoice: invoice.description,
      journey: invoice.trips.title,
      receivedOn: day(r.received_on),
      ...(r.reference ? { reference: r.reference } : {}),
      balance: money(Math.max(0, Number(invoice.amount) - Number(invoice.amount_paid)), invoice.currency),
    },
  });
  await note(admin, "payment", outcome, c.id, invoice.trip_id);
  return { tripId: invoice.trip_id, result: { name: c.full_name, outcome } };
}

type Traveller = { clientId: string; name: string; userId: string; informed: boolean };

/** The travellers who can genuinely open a journey right now, judged by the database's own deposit check. */
async function openTravellers(db: Db, admin: Db, tripId: string) {
  const { data: trip } = await db.from("trips").select("id, title, destination, start_date, end_date, status, is_template, itinerary_notified_at").eq("id", tripId).maybeSingle();
  if (!trip) return { trip: null, open: [] as Traveller[], notice: null, lastNotifiedAt: null };
  // "Last notified" lives in an administrator-only record. The old journey field is still read, never written,
  // so a notice sent from the live website before it is updated still counts here.
  const { data: notice } = await db.from("trip_email_state").select("itinerary_notified_at").eq("trip_id", tripId).maybeSingle();
  const lastNotifiedAt = latestNotified(notice?.itinerary_notified_at, trip.itinerary_notified_at);
  const { data: rows } = await db
    .from("trip_clients")
    .select("client_id, access_status, access_email_at, clients!inner(full_name, user_id, access_enabled)")
    .eq("trip_id", tripId);
  const open: Traveller[] = [];
  for (const row of rows ?? []) {
    const c = row.clients;
    const base = { published: trip.status === "published", template: trip.is_template, linked: !!c.user_id, enabled: c.access_enabled, status: row.access_status };
    // The deposit is only asked about when everything else already allows access.
    let depositMet = false;
    if (row.access_status === "auto" && accessOpen({ ...base, status: "granted", depositMet: false })) {
      const { data } = await admin.rpc("deposit_met", { _trip_id: tripId, _client_id: row.client_id });
      depositMet = data === true;
    }
    if (c.user_id && accessOpen({ ...base, depositMet })) {
      open.push({ clientId: row.client_id, name: c.full_name, userId: c.user_id, informed: row.access_email_at !== null });
    }
  }
  return { trip, open, notice: notice ?? null, lastNotifiedAt };
}

/** Journey access: one email per traveller, only once access is genuinely open. A skipped email counts as handled. */
export async function sendAccessEmails(db: Db, admin: Db, tripId: string): Promise<EmailResult[]> {
  const { trip, open } = await openTravellers(db, admin, tripId);
  if (!trip) return [];
  const results: EmailResult[] = [];
  for (const t of open.filter((x) => !x.informed)) {
    const mine = () => db.from("trip_clients").update({ access_email_at: new Date().toISOString() }).eq("trip_id", tripId).eq("client_id", t.clientId);
    const { data: claimed } = await mine().is("access_email_at", null).select("client_id");
    if (!claimed?.length) continue;
    const dates = journeyDates(trip.start_date, trip.end_date);
    const outcome = await deliver("access-activated", await signInEmail(admin, t.userId), {
      key: `access-${tripId}-${t.clientId}`,
      data: { name: t.name, journey: trip.title, destination: trip.destination, ...(dates ? { dates } : {}), journeyUrl: `${BRAND.portal}/trips/${tripId}` },
    });
    if (outcome === "failed") await db.from("trip_clients").update({ access_email_at: null }).eq("trip_id", tripId).eq("client_id", t.clientId);
    await note(admin, "access", outcome, t.clientId, tripId);
    results.push({ name: t.name, outcome });
  }
  return results;
}

/** Who an itinerary update would go to, for the administrator's confirmation step. */
export async function itineraryAudience(db: Db, admin: Db, tripId: string) {
  const { open, lastNotifiedAt } = await openTravellers(db, admin, tripId);
  return {
    names: open.map((t) => t.name),
    lastNotifiedAt,
    waitMinutes: itineraryCooldownLeft(lastNotifiedAt),
  };
}

/** Itinerary update: only when an administrator asks, to travellers with open access, never twice within the cooldown. */
export async function sendItineraryUpdate(db: Db, admin: Db, tripId: string): Promise<{ waitMinutes: number; results: EmailResult[] }> {
  const { trip, open, notice, lastNotifiedAt } = await openTravellers(db, admin, tripId);
  if (!trip || !open.length) return { waitMinutes: 0, results: [] };
  const waitMinutes = itineraryCooldownLeft(lastNotifiedAt);
  if (waitMinutes > 0) return { waitMinutes, results: [] };
  const stamp = new Date().toISOString();
  // Only one caller can move the marker on from the value just read, so two presses cannot both send:
  // a first notice adds the journey's record (a second add is refused), a later one replaces the value it read.
  const previous = notice?.itinerary_notified_at ?? null;
  const state = () => db.from("trip_email_state");
  let claimed = false;
  if (!notice) {
    const { error } = await state().insert({ trip_id: tripId, itinerary_notified_at: stamp });
    claimed = !error;
  } else {
    const claim = state().update({ itinerary_notified_at: stamp }).eq("trip_id", tripId);
    const { data } = await (previous === null ? claim.is("itinerary_notified_at", null) : claim.eq("itinerary_notified_at", previous)).select("trip_id");
    claimed = !!data?.length;
  }
  if (!claimed) return { waitMinutes: itineraryCooldownLeft(stamp), results: [] };
  const dates = journeyDates(trip.start_date, trip.end_date);
  const results: EmailResult[] = [];
  for (const t of open) {
    const outcome = await deliver("itinerary-update", await signInEmail(admin, t.userId), {
      key: `itinerary-${tripId}-${t.clientId}-${Date.parse(stamp)}`,
      data: { name: t.name, journey: trip.title, ...(dates ? { dates } : {}), journeyUrl: `${BRAND.portal}/trips/${tripId}` },
    });
    await note(admin, "itinerary", outcome, t.clientId, tripId);
    results.push({ name: t.name, outcome });
  }
  // When a send failed and nobody was told, give the time back so the notice can be sent again without waiting.
  if (results.some((r) => r.outcome === "failed") && !results.some((r) => r.outcome === "sent")) {
    await state().update({ itinerary_notified_at: previous }).eq("trip_id", tripId).eq("itinerary_notified_at", stamp);
  }
  return { waitMinutes: 0, results };
}

/** Recent delivery events, as the email service recorded them. */
export async function recentEmailEvents() {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) return { events: [], historyStartsAt: null as string | null, error: "The email service is not reachable from here." };
  try {
    const logs = await listEmailLogs({ limit: 100 }, { apiKey });
    return {
      events: logs.data.map((e) => ({ at: e.timestamp, recipient: e.recipient, type: e.event_type, status: e.status ?? null, tags: e.tags ?? [] })),
      historyStartsAt: logs.history_starts_at as string | null,
      error: null as string | null,
    };
  } catch (error) {
    console.error("[client-email] reading delivery events failed:", error instanceof EmailAPIError ? `${error.status} ${error.code ?? ""}` : error);
    return { events: [], historyStartsAt: null as string | null, error: "Delivery activity could not be loaded. Please try again." };
  }
}
