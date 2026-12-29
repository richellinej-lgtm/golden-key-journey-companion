import { describe, expect, it } from "vitest";
import { EMAIL_LIVE, TEMPLATE_SWITCH, accessOpen, businessDay, businessToday, isRecent, itineraryCooldownLeft, latestNotified, mayDeliver, mayEmail, outcomeMessage, paymentRecipient, shouldNote, verifiedPaymentAddress } from "@/lib/client-emails";

const open = { published: true, template: false, linked: true, enabled: true, status: "auto" as const, depositMet: true };

describe("automated client emails", () => {
  it("has only the approved Stage 1 emails switched on: payment and account deletion confirmations", () => {
    expect(EMAIL_LIVE).toEqual({ welcome: false, payment: true, access: false, itinerary: false, request: false, deletion: true, pre7: false, pre1: false, arrival: false, review: false });
    for (const template of ["payment-confirmation", "deletion-confirmation"]) expect(mayDeliver(template, "a.real.client@example.com")).toBe(true);
    for (const template of ["welcome", "access-activated", "itinerary-update", "request-acknowledgement"]) {
      expect(mayDeliver(template, "a.real.client@example.com")).toBe(false);
      expect(mayDeliver(template, "richellinej+emailtest@gmail.com")).toBe(true);
    }
  });
  it("switching one email on does not switch on any other", () => {
    const live = { welcome: false, payment: true, access: false, itinerary: false, request: false, deletion: false, pre7: false, pre1: false, arrival: false, review: false };
    expect(mayDeliver("payment-confirmation", "a.real.client@example.com", live)).toBe(true);
    for (const template of ["welcome", "access-activated", "itinerary-update", "request-acknowledgement", "deletion-confirmation"]) {
      expect(mayDeliver(template, "a.real.client@example.com", live)).toBe(false);
    }
  });
  it("has a switch for each of the ten emails and sends no unlisted email to clients", () => {
    expect(new Set(Object.values(TEMPLATE_SWITCH))).toEqual(new Set(Object.keys(EMAIL_LIVE)));
    const allOn = { welcome: true, payment: true, access: true, itinerary: true, request: true, deletion: true, pre7: true, pre1: true, arrival: true, review: true };
    expect(mayDeliver("some-other-email", "a.real.client@example.com", allOn)).toBe(false);
    expect(mayDeliver("payment-confirmation", "deleted-1@deleted.invalid", allOn)).toBe(false);
  });
  it("writes down every email held back in test mode or blocked, so none is missed silently", () => {
    for (const kind of ["welcome", "payment", "access", "itinerary", "request"] as const) {
      expect(shouldNote(kind, "test_mode")).toBe(true);
      expect(shouldNote(kind, "suppressed")).toBe(true);
      expect(shouldNote(kind, "sent")).toBe(false);
      expect(shouldNote(kind, "already")).toBe(false);
    }
    expect(shouldNote("payment", "failed")).toBe(true);
    expect(shouldNote("request", "failed")).toBe(true);
  });
  it("in test mode, emails only the approved fictional accounts", () => {
    expect(mayEmail("richellinej+deletiontest@gmail.com", true)).toBe(true);
    expect(mayEmail("richellinej+emailtest@gmail.com", true)).toBe(true);
    expect(mayEmail(" RichellineJ+EmailTest@gmail.com ", true)).toBe(true);
    expect(mayEmail("richellinej+review@gmail.com", true)).toBe(false);
    expect(mayEmail("richellinej+test2@gmail.com", true)).toBe(false);
    expect(mayEmail("a.real.client@example.com", true)).toBe(false);
  });
  it("never emails a missing or deleted address, even when live", () => {
    expect(mayEmail(null, false)).toBe(false);
    expect(mayEmail("", false)).toBe(false);
    expect(mayEmail("deleted-123@deleted.invalid", false)).toBe(false);
    expect(mayEmail("a.real.client@example.com", false)).toBe(true);
  });
  it("sends a payment confirmation for an own invoice to that client only", () => {
    expect(paymentRecipient("client-a", "client-b", ["client-a", "client-b"])).toBe("client-a");
  });
  it("sends a shared invoice's confirmation only to the payer the administrator picked", () => {
    expect(paymentRecipient(null, "client-b", ["client-a", "client-b"])).toBe("client-b");
    expect(paymentRecipient(null, undefined, ["client-a", "client-b"])).toBeNull();
    expect(paymentRecipient(null, "", ["client-a", "client-b"])).toBeNull();
  });
  it("sends a payment confirmation only to a verified sign-in address, never to a contact address", () => {
    const recorded = "2026-12-29T01:00:00Z";
    expect(verifiedPaymentAddress({ email: "client@example.com", confirmedAt: "2026-12-20T10:00:00Z" }, recorded)).toBe("client@example.com");
    expect(verifiedPaymentAddress(null, recorded)).toBeNull();
    expect(verifiedPaymentAddress({ email: "client@example.com", confirmedAt: null }, recorded)).toBeNull();
    expect(verifiedPaymentAddress({ email: null, confirmedAt: "2026-12-20T10:00:00Z" }, recorded)).toBeNull();
  });
  it("does not send a held-back confirmation when the client activates after the payment was recorded", () => {
    expect(verifiedPaymentAddress({ email: "client@example.com", confirmedAt: "2026-12-29T01:03:00Z" }, "2026-12-29T01:00:00Z")).toBeNull();
    expect(verifiedPaymentAddress({ email: "client@example.com", confirmedAt: "2026-12-20T10:00:00Z" }, null)).toBeNull();
  });
  it("tells the administrator and lists the case when the client's address is unverified", () => {
    const m = outcomeMessage("Payment confirmation", { name: "A", outcome: "unverified" });
    expect(m?.tone).toBe("error");
    expect(m?.text).toContain("not verified");
    expect(shouldNote("payment", "unverified")).toBe(true);
  });
  it("refuses a payer who is not a traveller on that journey", () => {
    expect(paymentRecipient(null, "outsider", ["client-a", "client-b"])).toBeNull();
  });
  it("does not email historical payments or requests", () => {
    const now = new Date("2026-12-28T12:00:00Z");
    expect(isRecent("2026-12-28T11:55:00Z", now)).toBe(true);
    expect(isRecent("2026-12-28T11:49:00Z", now)).toBe(false);
    expect(isRecent("2026-12-01T09:00:00Z", now)).toBe(false);
    expect(isRecent("2026-12-28T12:30:00Z", now)).toBe(false);
    expect(isRecent(null, now)).toBe(false);
  });
  it("treats access as open only with a verified deposit or an administrator's grant", () => {
    expect(accessOpen(open)).toBe(true);
    expect(accessOpen({ ...open, depositMet: false })).toBe(false);
    expect(accessOpen({ ...open, status: "granted", depositMet: false })).toBe(true);
    expect(accessOpen({ ...open, status: "revoked" })).toBe(false);
  });
  it("treats access as closed for a draft, a template, a deactivated client or a client without an account", () => {
    expect(accessOpen({ ...open, published: false })).toBe(false);
    expect(accessOpen({ ...open, template: true })).toBe(false);
    expect(accessOpen({ ...open, enabled: false })).toBe(false);
    expect(accessOpen({ ...open, linked: false })).toBe(false);
  });
  it("allows an itinerary notification at most once per 15 minutes", () => {
    const now = new Date("2026-12-28T12:00:00Z");
    expect(itineraryCooldownLeft(null, now)).toBe(0);
    expect(itineraryCooldownLeft("2026-12-28T11:50:00Z", now)).toBe(5);
    expect(itineraryCooldownLeft("2026-12-28T11:45:00Z", now)).toBe(0);
  });
  it("tells the administrator about a failed or skipped email, and stays silent about a repeat", () => {
    expect(outcomeMessage("Payment confirmation", { name: "A", outcome: "failed" })?.tone).toBe("error");
    expect(outcomeMessage("Payment confirmation", { name: "A", outcome: "test_mode" })?.tone).toBe("info");
    expect(outcomeMessage("Payment confirmation", { name: "A", outcome: "already" })).toBeNull();
  });

  it("states payment and deletion dates as the day it is in Curaçao", () => {
    // 01:48 UTC on 28 December is still 21:48 on 27 December in Curaçao (UTC-4).
    expect(businessDay("2026-12-28T01:48:05Z")).toBe("27 December 2026");
    expect(businessToday(new Date("2026-12-28T01:05:22Z"))).toBe("2026-12-27");
    expect(businessDay("2026-12-28T04:00:00Z")).toBe("28 December 2026");
    expect(businessToday(new Date("2026-12-28T04:00:00Z"))).toBe("2026-12-28");
  });
});

describe("last notified during the move to the administrator-only record", () => {
  it("uses the later of the new record and the old journey field", () => {
    expect(latestNotified(null, null)).toBeNull();
    expect(latestNotified("2026-12-28T10:00:00Z", null)).toBe("2026-12-28T10:00:00Z");
    expect(latestNotified(null, "2026-12-28T10:00:00Z")).toBe("2026-12-28T10:00:00Z");
    // A notice sent from the live website (old field) after the copy still blocks a repeat.
    expect(latestNotified("2026-12-28T10:00:00Z", "2026-12-28T11:55:00Z")).toBe("2026-12-28T11:55:00Z");
    expect(latestNotified("2026-12-28T11:55:00Z", "2026-12-28T10:00:00Z")).toBe("2026-12-28T11:55:00Z");
    expect(itineraryCooldownLeft(latestNotified("2026-12-28T10:00:00Z", "2026-12-28T11:55:00Z"), new Date("2026-12-28T12:00:00Z"))).toBe(10);
  });
});
