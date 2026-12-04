import { describe, expect, it } from "vitest";
import { daysUntil, isPastTrip, outstanding } from "@/lib/trip-utils";

const today = new Date(2026, 11, 4);
describe("trip rules", () => {
  it("counts down days to departure", () => expect(daysUntil("2026-12-18", today)).toBe(14));
  it("treats a trip as past only after its end date", () => {
    expect(isPastTrip({ start_date: "2026-12-01", end_date: "2026-12-04" }, today)).toBe(false);
    expect(isPastTrip({ start_date: "2025-11-12", end_date: "2025-11-18" }, today)).toBe(true);
  });
  it("outstanding balance is amount minus paid, zero once paid", () => {
    expect(outstanding({ amount: 9500, amount_paid: 4750, status: "partial" })).toBe(4750);
    expect(outstanding({ amount: 100, amount_paid: 0, status: "paid" })).toBe(0);
  });
});
