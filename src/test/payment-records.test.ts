import { describe, expect, it } from "vitest";
import { actorLabel, businessMoment, correctionPatch } from "@/lib/payment-records";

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
