import { beforeEach, describe, expect, it, vi } from "vitest";
import { businessToday } from "@/lib/client-emails";
import { addDays } from "@/lib/timed-emails";
import { findDue, sendTimed } from "@/lib/timed-emails.server";

/**
 * A simulated calendar: the real daily check and the real send step are run morning after morning against an
 * in-memory database and a stand-in email service. No real account is read and no email leaves.
 */
const { deliver, note, email } = vi.hoisted(() => ({ deliver: vi.fn(), note: vi.fn(), email: vi.fn() }));
vi.mock("@/lib/client-emails.server", () => ({ deliverWithReason: deliver, note, signInEmail: email }));
vi.mock("@/lib/timed-email-test-scope", () => ({
  TIMED_EMAIL_TEST_SCOPE: { tripIds: ["trip"], clientIds: ["client"] },
  scheduledTestRecipientAllowed: (tripId: string, clientId: string) => tripId === "trip" && clientId === "client",
}));

type Marker = { trip_id: string; client_id: string; kind: string; due_on: string; outcome: string | null };

function world() {
  const trip = { id: "trip", title: "Sample journey", destination: "Caribbean cruise", country: "Sint Maarten", start_date: "2027-06-17", end_date: "2027-06-24", status: "published", is_template: false, is_test: true, concierge_name: null, concierge_whatsapp: null };
  const client = { full_name: "Amelia Sample", user_id: "user", access_enabled: true };
  const traveller = { client_id: "client", access_status: "granted", clients: client };
  const markers: Marker[] = [];
  const db = {
    from(table: string) {
      let action = "read";
      let payload: any;
      const filters: Record<string, unknown> = {};
      const matches = (row: any) => Object.entries(filters).every(([k, v]) => row[k] === v);
      const run = () => {
        if (table === "trips") return { data: matches(trip) ? [trip] : [], error: null };
        if (table === "trip_clients") return { data: [traveller], error: null };
        if (action === "insert") {
          // The database allows one record per journey, traveller and email.
          if (markers.some((m) => m.trip_id === payload.trip_id && m.client_id === payload.client_id && m.kind === payload.kind)) return { data: null, error: { code: "23505" } };
          markers.push({ outcome: null, ...payload });
          return { data: null, error: null };
        }
        if (action === "delete") {
          for (let i = markers.length - 1; i >= 0; i--) if (matches(markers[i])) markers.splice(i, 1);
          return { data: null, error: null };
        }
        if (action === "update") {
          for (const m of markers.filter(matches)) Object.assign(m, payload);
          return { data: null, error: null };
        }
        return { data: markers.filter(matches), error: null };
      };
      const q: any = {
        select: () => q, order: () => q, or: () => q, in: () => q,
        eq(key: string, value: unknown) { filters[key] = value; return q; },
        insert(row: unknown) { action = "insert"; payload = row; return q; },
        delete() { action = "delete"; return q; },
        update(row: unknown) { action = "update"; payload = row; return q; },
        maybeSingle: () => Promise.resolve({ data: trip, error: null }),
        then: (resolve: (v: unknown) => unknown) => Promise.resolve(resolve(run())),
      };
      return q;
    },
    rpc: () => Promise.resolve({ data: true, error: null }),
  };
  return { db, trip, client, traveller, markers };
}
type World = ReturnType<typeof world>;

/** What the stand-in email service accepted: [Curaçao day, template]. */
let accepted: [string, string][] = [];
let unsubscribed = false;

/** One morning's check at 9:20 AM in Curaçao (13:20 UTC), run `times` times in a row. */
async function morning(w: World, day: string, times = 2): Promise<string[]> {
  const now = new Date(`${day}T13:20:00Z`);
  const outcomes: string[] = [];
  for (let run = 0; run < times; run++) {
    for (const item of await findDue(w.db as never, undefined, now)) outcomes.push(await sendTimed(w.db as never, item, now, 0));
  }
  return outcomes;
}
/** Every morning from `from` to `to`, with optional changes made before a given morning's check. */
async function calendar(w: World, from: string, to: string, changes: Record<string, () => void> = {}): Promise<void> {
  for (let day: string | null = from; day && day <= to; day = addDays(day, 1)) {
    changes[day]?.();
    await morning(w, day);
  }
}

beforeEach(() => {
  deliver.mockReset(); note.mockReset(); email.mockReset();
  accepted = [];
  unsubscribed = false;
  email.mockResolvedValue("richellinej+emailtest@gmail.com");
  deliver.mockImplementation(async (template: string, _to: string, opts: { key: string }) => {
    if (unsubscribed) return { outcome: "suppressed", reason: "recipient_suppressed" };
    accepted.push([opts.key, template]);
    return { outcome: "sent", reason: "accepted" };
  });
});
const sentOn = (w: World) => w.markers.filter((m) => m.outcome === "sent").map((m) => [m.due_on, m.kind]).sort();

describe("scheduled journey emails over a simulated calendar", () => {
  it("five weeks of mornings, checked twice each, send the four emails once each on their own day", async () => {
    const w = world();
    await calendar(w, "2027-06-01", "2027-07-05");
    expect(sentOn(w)).toEqual([["2027-06-10", "pre7"], ["2027-06-16", "pre1"], ["2027-06-17", "arrival"], ["2027-06-25", "review"]]);
    expect(accepted.map(([, template]) => template)).toEqual(["journey-seven-days", "journey-tomorrow", "journey-arrival", "journey-review"]);
    expect(new Set(accepted.map(([key]) => key)).size).toBe(4);
  });
  it("counts the day in Curaçao: one minute before midnight there is still the day before arrival", async () => {
    const w = world();
    // 03:59 UTC on 17 June is 11:59 PM on 16 June in Curaçao; 04:00 UTC is midnight on 17 June.
    expect((await findDue(w.db as never, undefined, new Date("2027-06-17T03:59:00Z"))).map((i) => i.kind)).toEqual(["pre1"]);
    expect((await findDue(w.db as never, undefined, new Date("2027-06-17T04:00:00Z"))).map((i) => i.kind)).toEqual(["arrival"]);
    // Curaçao keeps the same clock all year, so 9:00 AM is 13:00 UTC in January and in July.
    expect(businessToday(new Date("2027-01-15T13:00:00Z"))).toBe("2027-01-15");
    expect(businessToday(new Date("2027-01-15T03:59:00Z"))).toBe("2027-01-14");
    expect(businessToday(new Date("2027-07-15T03:59:00Z"))).toBe("2027-07-14");
  });
  it("a journey cancelled after its first email sends nothing more", async () => {
    const w = world();
    await calendar(w, "2027-06-01", "2027-07-05", { "2027-06-12": () => { w.trip.status = "archived"; } });
    expect(sentOn(w)).toEqual([["2027-06-10", "pre7"]]);
    expect(deliver).toHaveBeenCalledTimes(1);
  });
  it("a journey cancelled and restored after arrival day does not catch up on the days it missed", async () => {
    const w = world();
    await calendar(w, "2027-06-01", "2027-07-05", {
      "2027-06-12": () => { w.trip.status = "archived"; },
      "2027-06-18": () => { w.trip.status = "published"; },
    });
    expect(sentOn(w)).toEqual([["2027-06-10", "pre7"], ["2027-06-25", "review"]]);
  });
  it("a morning with no check is not made up the next day", async () => {
    const w = world();
    await calendar(w, "2027-06-01", "2027-06-16");
    await calendar(w, "2027-06-18", "2027-07-05");
    expect(sentOn(w)).toEqual([["2027-06-10", "pre7"], ["2027-06-16", "pre1"], ["2027-06-25", "review"]]);
  });
  it("moved dates: the remaining emails follow the new dates and the one already sent is not repeated", async () => {
    const w = world();
    await calendar(w, "2027-06-01", "2027-07-10", { "2027-06-12": () => { w.trip.start_date = "2027-06-27"; w.trip.end_date = "2027-07-02"; } });
    // 20 June is seven days before the new arrival: no second seven-day email.
    expect(sentOn(w)).toEqual([["2027-06-10", "pre7"], ["2027-06-26", "pre1"], ["2027-06-27", "arrival"], ["2027-07-03", "review"]]);
    expect(deliver).toHaveBeenCalledTimes(4);
  });
  it("a traveller who unsubscribes receives nothing afterwards, and each skipped email is listed for the administrator", async () => {
    const w = world();
    await calendar(w, "2027-06-01", "2027-07-05", { "2027-06-15": () => { unsubscribed = true; } });
    expect(sentOn(w)).toEqual([["2027-06-10", "pre7"]]);
    expect(accepted).toHaveLength(1);
    expect(w.markers).toHaveLength(1);
    for (const kind of ["pre1", "arrival", "review"]) expect(note).toHaveBeenCalledWith(w.db, kind, "suppressed", "client", "trip");
  });
  it("emails skipped while unsubscribed are not sent later when the traveller subscribes again", async () => {
    const w = world();
    await calendar(w, "2027-06-01", "2027-07-05", {
      "2027-06-15": () => { unsubscribed = true; },
      "2027-06-18": () => { unsubscribed = false; },
    });
    expect(sentOn(w)).toEqual([["2027-06-10", "pre7"], ["2027-06-25", "review"]]);
  });
  it("a traveller whose access is revoked, or whose account is switched off, receives nothing from that day", async () => {
    const revoked = world();
    await calendar(revoked, "2027-06-01", "2027-07-05", { "2027-06-14": () => { revoked.traveller.access_status = "revoked"; } });
    expect(sentOn(revoked)).toEqual([["2027-06-10", "pre7"]]);
    const off = world();
    await calendar(off, "2027-06-01", "2027-07-05", { "2027-06-17": () => { off.client.access_enabled = false; } });
    expect(sentOn(off)).toEqual([["2027-06-10", "pre7"], ["2027-06-16", "pre1"]]);
    expect(deliver).toHaveBeenCalledTimes(3);
  });
  it("two checks at the same instant send one email, not two", async () => {
    const w = world();
    const now = new Date("2027-06-17T13:20:00Z");
    const due = await findDue(w.db as never, undefined, now);
    expect(due).toHaveLength(1);
    const item = due[0]!;
    const outcomes = await Promise.all([sendTimed(w.db as never, item, now, 0), sendTimed(w.db as never, item, now, 0)]);
    expect(outcomes.sort()).toEqual(["already", "sent"]);
    expect(deliver).toHaveBeenCalledTimes(1);
  });
});
