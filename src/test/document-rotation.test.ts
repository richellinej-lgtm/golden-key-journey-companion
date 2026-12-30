import { describe, expect, it } from "vitest";
import { ROTATION_LIVE, ROTATION_PREVIEW_FROM, rotatedPath, rotationCovers, rotationMessage, travellersLockedByVoid } from "@/lib/document-rotation";

const A = "client-a";
const B = "client-b";
const inv = (id: string, client_id: string | null, amount: number, amount_paid: number) => ({ id, client_id, amount, amount_paid });
const auto = (clientId: string) => ({ clientId, status: "auto" as const, enabled: true });

describe("document address rotation", () => {
  it("is not switched on for genuine documents", () => expect(ROTATION_LIVE).toBe(false));
  it("covers only new documents on test journeys until switched on", () => {
    const fresh = { created_at: "2026-12-30T16:00:00+00:00" };
    const existing = { created_at: "2026-12-27T10:00:00+00:00" };
    expect(rotationCovers({ is_test: true }, fresh, false)).toBe(true);
    expect(rotationCovers({ is_test: true }, existing, false)).toBe(false);
    expect(rotationCovers({ is_test: false }, fresh, false)).toBe(false);
    expect(rotationCovers({ is_test: false }, existing, true)).toBe(true);
    expect(Date.parse(ROTATION_PREVIEW_FROM)).toBeGreaterThan(Date.parse("2026-12-27T23:59:59Z"));
  });
  it("keeps the folder and file name and never returns the old address", () => {
    const first = rotatedPath("trip-1/docs/1766000000000-Hotel_voucher.pdf", 1767000000000, "ab12cd34");
    expect(first).toBe("trip-1/docs/1767000000000-ab12cd34-Hotel_voucher.pdf");
    expect(rotatedPath(first!, 1768000000000, "ffff0000")).toBe("trip-1/docs/1768000000000-ffff0000-Hotel_voucher.pdf");
    expect(rotatedPath("no-folder.pdf", 1, "ab12cd34")).toBeNull();
  });
  it("moves documents when a voided payment locks a traveller on the payment rule", () => {
    expect(travellersLockedByVoid({ invoices: [inv("i1", A, 1000, 0)], voidedInvoiceId: "i1", voidedAmount: 500, travellers: [auto(A)] })).toEqual([A]);
  });
  it("does not move documents when the deposit is still met after the void", () => {
    expect(travellersLockedByVoid({ invoices: [inv("i1", A, 1000, 500)], voidedInvoiceId: "i1", voidedAmount: 300, travellers: [auto(A)] })).toEqual([]);
  });
  it("does not move documents when the traveller had no access before the void", () => {
    expect(travellersLockedByVoid({ invoices: [inv("i1", A, 1000, 0)], voidedInvoiceId: "i1", voidedAmount: 100, travellers: [auto(A)] })).toEqual([]);
  });
  it("ignores travellers granted access by an administrator, revoked or switched off", () => {
    const invoices = [inv("i1", null, 1000, 0)];
    const travellers = [{ clientId: A, status: "granted" as const, enabled: true }, { clientId: B, status: "revoked" as const, enabled: true }, { clientId: "c", status: "auto" as const, enabled: false }];
    expect(travellersLockedByVoid({ invoices, voidedInvoiceId: "i1", voidedAmount: 1000, travellers })).toEqual([]);
  });
  it("judges separately invoiced travellers on their own invoices", () => {
    const invoices = [inv("shared", null, 4000, 0), inv("own-b", B, 1000, 1000)];
    expect(travellersLockedByVoid({ invoices, voidedInvoiceId: "shared", voidedAmount: 2000, travellers: [auto(A), auto(B)] })).toEqual([A]);
  });
  it("reports a failed move as an error and stays quiet when nothing moved", () => {
    expect(rotationMessage({ moved: 2, failed: 1, held: 0 })?.tone).toBe("error");
    expect(rotationMessage({ moved: 1, failed: 0, held: 0 })?.tone).toBe("success");
    expect(rotationMessage({ moved: 0, failed: 0, held: 3 })).toBeNull();
  });
});
