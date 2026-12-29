import { beforeEach, describe, expect, it, vi } from "vitest";
import { sendTimed, type DueItem } from "@/lib/timed-emails.server";

const { deliver, note, email } = vi.hoisted(() => ({ deliver: vi.fn(), note: vi.fn(), email: vi.fn() }));
vi.mock("@/lib/client-emails.server", () => ({ deliverWithReason: deliver, note, signInEmail: email }));

/** Small in-memory database double: runs the send logic, including its atomic claim, without writing to any real account. */
function database() {
  const trip = { id: "trip", title: "Sample journey", destination: "Mediterranean cruise", country: "Italy", start_date: "2027-06-17", end_date: "2027-06-24", status: "published", is_template: false, is_test: true, concierge_name: null, concierge_whatsapp: null };
  const client = { full_name: "Amelia Sample", user_id: "user", access_enabled: true };
  const traveller = { client_id: "client", access_status: "granted", clients: client };
  let claimed = false;
  const calls: string[] = [];
  const db = { from(table: string) {
    let action = "read";
    const q: any = {
      select() { return q; }, eq() { return q; }, order() { return q; },
      insert() { action = "insert"; return q; }, delete() { action = "delete"; return q; }, update() { action = "update"; return q; },
      maybeSingle() { return Promise.resolve({ data: trip, error: null }); },
      then(resolve: (v: any) => any) {
        if (table === "trip_clients") return Promise.resolve(resolve({ data: [traveller], error: null }));
        calls.push(action);
        if (action === "insert") {
          if (claimed) return Promise.resolve(resolve({ data: null, error: { code: "23505" } }));
          claimed = true;
        }
        if (action === "delete") claimed = false;
        return Promise.resolve(resolve({ data: [], error: null }));
      },
    };
    return q;
  } };
  return { db, trip, traveller, calls, isClaimed: () => claimed };
}
const item: DueItem = { id: "pre1-trip-client", tripId: "trip", clientId: "client", kind: "pre1" };
const now = new Date("2027-06-16T13:00:00Z");

beforeEach(() => {
  deliver.mockReset(); note.mockReset(); email.mockReset();
  email.mockResolvedValue("richellinej+emailtest@gmail.com");
});

describe("scheduled journey email sending", () => {
  it("keeps a suppressed send handled and lists it for the administrator; never tries to bypass an unsubscribe", async () => {
    const s = database();
    deliver.mockResolvedValue({ outcome: "suppressed", reason: "recipient_suppressed" });
    expect(await sendTimed(s.db as never, item, now)).toBe("suppressed");
    expect(s.isClaimed()).toBe(true);
    expect(note).toHaveBeenCalledWith(s.db, "pre1", "suppressed", "client", "trip");
    expect(await sendTimed(s.db as never, item, now)).toBe("already");
    expect(deliver).toHaveBeenCalledTimes(1);
  });
  it("a failed send releases its claim and lists the failure, but is never sent on a later day", async () => {
    const s = database();
    deliver.mockResolvedValue({ outcome: "failed", reason: "503 service_unavailable" });
    expect(await sendTimed(s.db as never, item, now)).toBe("failed");
    expect(s.isClaimed()).toBe(false);
    expect(note).toHaveBeenCalledWith(s.db, "pre1", "failed", "client", "trip");
    expect(await sendTimed(s.db as never, item, new Date("2027-06-17T13:00:00Z"))).toBe("not_eligible");
    expect(deliver).toHaveBeenCalledTimes(1);
  });
  it("when rate limited, waits once and repeats with exactly the same idempotency key", async () => {
    const s = database();
    deliver.mockResolvedValueOnce({ outcome: "failed", reason: "429 rate_limited" }).mockResolvedValueOnce({ outcome: "sent", reason: "accepted" });
    expect(await sendTimed(s.db as never, item, now, 0)).toBe("sent");
    expect(deliver).toHaveBeenCalledTimes(2);
    expect(deliver.mock.calls[0]?.[2]?.key).toBe(deliver.mock.calls[1]?.[2]?.key);
    expect(s.isClaimed()).toBe(true);
  });
  it("stops after the second rate limit failure and releases the claim", async () => {
    const s = database();
    deliver.mockResolvedValue({ outcome: "failed", reason: "429 rate_limited" });
    expect(await sendTimed(s.db as never, item, now, 0)).toBe("failed");
    expect(deliver).toHaveBeenCalledTimes(2);
    expect(s.isClaimed()).toBe(false);
  });
  it("a sent email is not repeated when the dates move, even if it becomes due again", async () => {
    const s = database();
    deliver.mockResolvedValue({ outcome: "sent", reason: "accepted" });
    expect(await sendTimed(s.db as never, item, now)).toBe("sent");
    s.trip.start_date = "2027-06-20";
    expect(await sendTimed(s.db as never, item, new Date("2027-06-19T13:00:00Z"))).toBe("already");
    expect(deliver).toHaveBeenCalledTimes(1);
  });
  it("always checks publication, dates and access again before sending, even if the daily check listed the email", async () => {
    const s = database();
    s.trip.status = "archived";
    expect(await sendTimed(s.db as never, item, now)).toBe("not_eligible");
    s.trip.status = "published"; s.trip.start_date = "2027-06-20";
    expect(await sendTimed(s.db as never, item, now)).toBe("not_eligible");
    s.trip.start_date = "2027-06-17"; s.traveller.access_status = "revoked";
    expect(await sendTimed(s.db as never, item, now)).toBe("not_eligible");
    expect(deliver).not.toHaveBeenCalled();
    expect(s.isClaimed()).toBe(false);
  });
});
