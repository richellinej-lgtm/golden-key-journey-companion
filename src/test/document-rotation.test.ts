import { describe, expect, it } from "vitest";
import { ROTATION_LIVE, ROTATION_COVERS_FROM, PHOTO_ROTATION_LIVE, emptyResult, photoRotationCovers, rotatedPath, rotationCovers, journeyViewers, lostAccess, rotationMessage } from "@/lib/document-rotation";

const A = "client-a";
const B = "client-b";
const inv = (id: string, client_id: string | null, amount: number, amount_paid: number) => ({ id, client_id, amount, amount_paid });
const auto = (clientId: string) => ({ clientId, status: "auto" as const, enabled: true });
const granted = (clientId: string) => ({ clientId, status: "granted" as const, enabled: true });

describe("document address rotation", () => {
  it("is switched on for genuine journeys (owner's approval, 31 December 2026)", () => expect(ROTATION_LIVE).toBe(true));
  it("never moves a document uploaded before the protection existed, on any journey, switched on or not", () => {
    const existing = { created_at: "2026-12-27T10:00:00+00:00" };
    for (const live of [true, false]) for (const is_test of [true, false]) expect(rotationCovers({ is_test }, existing, live)).toBe(false);
    expect(rotationCovers({ is_test: false }, { created_at: "2026-12-30T15:29:59Z" })).toBe(false);
    expect(rotationCovers({ is_test: false }, { created_at: "2026-12-30T15:30:00Z" })).toBe(true);
  });
  it("covers new documents on test journeys only while switched off, and on every journey once switched on", () => {
    const fresh = { created_at: "2026-12-30T16:00:00+00:00" };
    const existing = { created_at: "2026-12-27T10:00:00+00:00" };
    expect(rotationCovers({ is_test: true }, fresh, false)).toBe(true);
    expect(rotationCovers({ is_test: true }, existing, false)).toBe(false);
    expect(rotationCovers({ is_test: false }, fresh, false)).toBe(false);
    expect(rotationCovers({ is_test: false }, fresh, true)).toBe(true);
    expect(rotationCovers({ is_test: false }, existing, true)).toBe(false);
    expect(Date.parse(ROTATION_COVERS_FROM)).toBeGreaterThan(Date.parse("2026-12-27T23:59:59Z"));
  });
  it("keeps the folder and file name and never returns the old address", () => {
    const first = rotatedPath("trip-1/docs/1766000000000-Hotel_voucher.pdf", 1767000000000, "ab12cd34");
    expect(first).toBe("trip-1/docs/1767000000000-ab12cd34-Hotel_voucher.pdf");
    expect(rotatedPath(first!, 1768000000000, "ffff0000")).toBe("trip-1/docs/1768000000000-ffff0000-Hotel_voucher.pdf");
    expect(rotatedPath("no-folder.pdf", 1, "ab12cd34")).toBeNull();
  });
  const open = { status: "published", is_template: false };
  const lost = (before: Parameters<typeof journeyViewers>[0], after: Parameters<typeof journeyViewers>[0]) => lostAccess(journeyViewers(before), journeyViewers(after));
  it("moves documents when a voided payment locks a traveller on the payment rule", () => {
    expect(lost({ trip: open, invoices: [inv("i1", A, 1000, 500)], travellers: [auto(A)] }, { trip: open, invoices: [inv("i1", A, 1000, 0)], travellers: [auto(A)] })).toEqual([A]);
  });
  it("does not move documents when the deposit is still met after the void", () => {
    expect(lost({ trip: open, invoices: [inv("i1", A, 1000, 800)], travellers: [auto(A)] }, { trip: open, invoices: [inv("i1", A, 1000, 500)], travellers: [auto(A)] })).toEqual([]);
  });
  it("does not move documents when the traveller had no access before the change", () => {
    expect(lost({ trip: open, invoices: [inv("i1", A, 1000, 100)], travellers: [auto(A)] }, { trip: open, invoices: [inv("i1", A, 1000, 0)], travellers: [auto(A)] })).toEqual([]);
  });
  it("moves documents when a traveller is removed from the journey, and not when they could not view it", () => {
    const invoices = [inv("i1", null, 1000, 0)];
    expect(lost({ trip: open, invoices, travellers: [granted(A), granted(B)] }, { trip: open, invoices, travellers: [granted(B)] })).toEqual([A]);
    expect(lost({ trip: open, invoices, travellers: [auto(A), granted(B)] }, { trip: open, invoices, travellers: [granted(B)] })).toEqual([]);
  });
  it("moves documents when a traveller returns to the payment rule without a verified deposit, and not with one", () => {
    expect(lost({ trip: open, invoices: [inv("i1", null, 1000, 499)], travellers: [granted(A)] }, { trip: open, invoices: [inv("i1", null, 1000, 499)], travellers: [auto(A)] })).toEqual([A]);
    expect(lost({ trip: open, invoices: [inv("i1", null, 1000, 500)], travellers: [granted(A)] }, { trip: open, invoices: [inv("i1", null, 1000, 500)], travellers: [auto(A)] })).toEqual([]);
  });
  it("moves documents when a new invoice means the 50% deposit is no longer met", () => {
    const before = [inv("i1", null, 1000, 500)];
    expect(lost({ trip: open, invoices: before, travellers: [auto(A), granted(B)] }, { trip: open, invoices: [...before, inv("i2", null, 200, 0)], travellers: [auto(A), granted(B)] })).toEqual([A]);
    expect(lost({ trip: open, invoices: [inv("i1", null, 1000, 600)], travellers: [auto(A)] }, { trip: open, invoices: [inv("i1", null, 1000, 600), inv("i2", null, 200, 0)], travellers: [auto(A)] })).toEqual([]);
  });
  it("judges separately invoiced travellers on their own invoices", () => {
    const shared = inv("shared", null, 4000, 2000);
    const travellers = [auto(A), auto(B)];
    expect(lost({ trip: open, invoices: [shared], travellers }, { trip: open, invoices: [shared, inv("own-b", B, 1000, 0)], travellers })).toEqual([B]);
  });
  it("treats everyone as having lost access when the journey is unpublished or made a template", () => {
    const state = { invoices: [], travellers: [granted(A), granted(B)] };
    expect(lost({ trip: open, ...state }, { trip: { status: "draft", is_template: false }, ...state })).toEqual([A, B]);
    expect(lost({ trip: open, ...state }, { trip: { status: "published", is_template: true }, ...state })).toEqual([A, B]);
  });
  it("counts a revoked or switched-off traveller as having lost access, and nobody when nothing changed", () => {
    const invoices = [inv("i1", null, 1000, 0)];
    expect(lost({ trip: open, invoices, travellers: [granted(A), granted(B)] }, { trip: open, invoices, travellers: [{ ...granted(A), status: "revoked" as const }, granted(B)] })).toEqual([A]);
    expect(lost({ trip: open, invoices, travellers: [granted(A)] }, { trip: open, invoices, travellers: [{ ...granted(A), enabled: false }] })).toEqual([A]);
    expect(lost({ trip: open, invoices, travellers: [granted(A)] }, { trip: open, invoices, travellers: [granted(A)] })).toEqual([]);
  });
  it("reports a failed move as an error and stays quiet when nothing moved", () => {
    expect(rotationMessage({ ...emptyResult(), moved: 2, failed: 1 })?.tone).toBe("error");
    expect(rotationMessage({ ...emptyResult(), moved: 1 })?.tone).toBe("success");
    expect(rotationMessage({ ...emptyResult(), held: 3 })).toBeNull();
  });
  it("is switched on for genuine photos; while off it covers a photo only when every journey showing it is a test journey", () => {
    expect(PHOTO_ROTATION_LIVE).toBe(true);
    expect(photoRotationCovers([true, true], false)).toBe(true);
    expect(photoRotationCovers([true, false], false)).toBe(false);
    // A journey that could not be found is not known to be fictional.
    expect(photoRotationCovers([true, undefined], false)).toBe(false);
    expect(photoRotationCovers([], false)).toBe(false);
    expect(photoRotationCovers([false], true)).toBe(true);
  });
  it("keeps a moved photo inside its journey's photo folder, so it is still recognised as an uploaded photo", () => {
    const T = "e0000000-0000-4000-8000-0000000000e1";
    expect(rotatedPath(`${T}/photos/1766000000000-villa.jpg`, 1767000000000, "ab12cd34")).toBe(`${T}/photos/1767000000000-ab12cd34-villa.jpg`);
  });
  it("names documents and photos separately in what the administrator is told", () => {
    expect(rotationMessage({ ...emptyResult(), moved: 2 })?.text).toBe("2 documents were given a new address.");
    expect(rotationMessage({ ...emptyResult(), photosMoved: 1 })?.text).toBe("1 photo was given a new address.");
    expect(rotationMessage({ ...emptyResult(), moved: 1, photosMoved: 3 })?.text).toBe("1 document and 3 photos were given a new address.");
    expect(rotationMessage({ ...emptyResult(), moved: 2, photosFailed: 1 })).toEqual({ tone: "error", text: 'Access was withdrawn, but 1 photo could not be given a new address. Nothing was lost; use "Try again" under Documents on the journey.' });
    expect(rotationMessage({ ...emptyResult(), photosHeld: 4 })).toBeNull();
  });
});
