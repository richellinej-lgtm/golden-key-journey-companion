import { describe, expect, it } from "vitest";
import { portalSwitchedOff, travellerAccess } from "@/lib/access";

const A = "client-a";
const B = "client-b";
const inv = (client_id: string | null, amount: number, amount_paid: number) => ({ client_id, amount, amount_paid });
const check = (invoices: ReturnType<typeof inv>[], clientId = A, status: "auto" | "granted" | "revoked" = "auto", enabled = true) =>
  travellerAccess({ status, enabled, invoices, clientId });

describe("journey access rule", () => {
  it("stays locked with no verified payment", () => {
    expect(check([inv(A, 1000, 0)]).canView).toBe(false);
    expect(check([inv(A, 1000, 0)]).state).toBe("awaiting");
  });
  it("stays locked at 49% and opens at a 50% deposit", () => {
    expect(check([inv(A, 1000, 490)]).canView).toBe(false);
    expect(check([inv(A, 1000, 500)]).state).toBe("deposit");
  });
  it("opens on full payment", () => expect(check([inv(A, 1000, 1000)]).state).toBe("paid_in_full"));
  it("gives no access to a journey without invoices unless granted", () => {
    expect(check([]).canView).toBe(false);
    expect(check([], A, "granted").canView).toBe(true);
  });
  it("covers every traveller of a group booking by the shared invoice", () => {
    const shared = [inv(null, 4000, 2000)];
    expect(check(shared, A).canView).toBe(true);
    expect(check(shared, B).canView).toBe(true);
  });
  it("verifies separately invoiced travellers individually", () => {
    const invoices = [inv(A, 1000, 1000), inv(B, 1000, 0), inv(null, 4000, 4000)];
    expect(check(invoices, A).canView).toBe(true);
    expect(check(invoices, B).canView).toBe(false);
  });
  it("revoked or deactivated always wins over payment", () => {
    expect(check([inv(A, 1000, 1000)], A, "revoked").canView).toBe(false);
    expect(check([inv(A, 1000, 1000)], A, "granted", false).canView).toBe(false);
  });
  it("reports the deposit still needed", () => expect(check([inv(A, 1000, 200)]).depositNeeded).toBe(300));
  it("leaves cancelled invoices out of what is owed", () => {
    const cancelled = { ...inv(A, 3000, 0), cancelled_at: "2026-12-28T00:00:00Z" };
    const r = check([cancelled, inv(A, 1000, 500)]);
    expect(r.due).toBe(1000);
    expect(r.state).toBe("deposit");
  });
  it("falls back to the shared invoice when a traveller's own invoices are all cancelled", () => {
    const cancelled = { ...inv(A, 3000, 0), cancelled_at: "2026-12-28T00:00:00Z" };
    expect(check([cancelled, inv(null, 2000, 1000)]).state).toBe("deposit");
    expect(check([cancelled]).canView).toBe(false);
  });
});

describe("switched-off account", () => {
  it("closes the portal for a client whose access is switched off", () => {
    expect(portalSwitchedOff({ isAdmin: false, client: { access_enabled: false } })).toBe(true);
  });
  it("leaves an active client, an administrator and an unlinked sign-in as they are", () => {
    expect(portalSwitchedOff({ isAdmin: false, client: { access_enabled: true } })).toBe(false);
    expect(portalSwitchedOff({ isAdmin: true, client: { access_enabled: false } })).toBe(false);
    expect(portalSwitchedOff({ isAdmin: false, client: null })).toBe(false);
  });
});
