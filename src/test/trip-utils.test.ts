import { describe, expect, it } from "vitest";
import { CONCIERGE_WHATSAPP_LINK, businessInvoices, daysUntil, isPastTrip, outstanding, whatsappLink } from "@/lib/trip-utils";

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
  it("leaves the invoices of fictional test journeys out of business totals", () => {
    const journeys = [{ id: "real", is_test: false }, { id: "test", is_test: true }];
    const invoices = [{ trip_id: "real", amount: 1000 }, { trip_id: "test", amount: 500 }];
    expect(businessInvoices(invoices, journeys)).toEqual([{ trip_id: "real", amount: 1000 }]);
  });
  it("concierge contact is the Golden Key Concierge WhatsApp number", () => expect(CONCIERGE_WHATSAPP_LINK).toBe("https://wa.me/17215840828"));
  it("a journey without a concierge number uses the default, a dedicated number is kept", () => {
    expect(whatsappLink(null, "Hi")).toBe("https://wa.me/17215840828?text=Hi");
    expect(whatsappLink("  ", "Hi")).toBe("https://wa.me/17215840828?text=Hi");
    expect(whatsappLink("+590 690 11 22 33", "Hi")).toBe("https://wa.me/590690112233?text=Hi");
  });
});
