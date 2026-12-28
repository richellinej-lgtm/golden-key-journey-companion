import { describe, expect, it } from "vitest";
import { actorLabel, businessMoment, cancelBlocker, correctionPatch, voidReasonPatch } from "@/lib/payment-records";

describe("correcting a verified payment record", () => {
  const current = { reference: "MERC-1", note: null };
  it("sends only the fields that changed", () => {
    expect(correctionPatch(current, { reference: "MERC-2", note: "" })).toEqual({ reference: "MERC-2" });
    expect(correctionPatch(current, { reference: " MERC-1 ", note: " wire " })).toEqual({ note: "wire" });
  });
  it("sends nothing when nothing changed", () => {
    expect(correctionPatch(current, { reference: "MERC-1", note: "  " })).toBe("empty");
  });
  it("never leaves the reference blank", () => {
    expect(correctionPatch(current, { reference: "  ", note: "x" })).toBe("reference_required");
  });
  it("can clear a note", () => {
    expect(correctionPatch({ reference: "A", note: "old" }, { reference: "A", note: "" })).toEqual({ note: null });
  });
});

describe("payment history display", () => {
  it("shows times in Curaçao time", () => {
    expect(businessMoment("2026-12-29T02:30:00Z")).toBe("28 December 2026, 22:30");
  });
  it("names the actor only as you or another administrator", () => {
    expect(actorLabel("a", "a")).toBe("you");
    expect(actorLabel("b", "a")).toBe("another administrator");
    expect(actorLabel(null, "a")).toBe("not recorded");
  });
});

describe("accounting for payments before cancelling an invoice", () => {
  const verified = { voided_at: null, void_reason: null };
  const voidedNoReason = { voided_at: "2026-12-28T00:00:00Z", void_reason: null };
  const refunded = { voided_at: "2026-12-28T00:00:00Z", void_reason: "refunded" };
  const mistake = { voided_at: "2026-12-28T00:00:00Z", void_reason: "recorded_in_error" };
  it("blocks cancelling while verified money is still on the invoice", () => {
    expect(cancelBlocker([verified])).toBe("verified");
    expect(cancelBlocker([refunded, verified])).toBe("verified");
  });
  it("blocks cancelling while a voided payment has no recorded reason", () => {
    expect(cancelBlocker([refunded, voidedNoReason])).toBe("unexplained");
  });
  it("allows cancelling once every payment is refunded or corrected", () => {
    expect(cancelBlocker([refunded, mistake])).toBeNull();
  });
  it("requires both a reason and its detail when voiding", () => {
    expect(voidReasonPatch({ reason: "", detail: "x" })).toBe("reason_required");
    expect(voidReasonPatch({ reason: "refunded", detail: "  " })).toBe("detail_required");
    expect(voidReasonPatch({ reason: "refunded", detail: " MERC-R1 " })).toEqual({ void_reason: "refunded", void_detail: "MERC-R1" });
    expect(voidReasonPatch({ reason: "cancelled", detail: "x" })).toBe("reason_required");
  });
});
