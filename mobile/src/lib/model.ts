import type { Database } from "./database.types";
export type Trip = Database["public"]["Tables"]["trips"]["Row"];
export type Booking = Database["public"]["Tables"]["itinerary_items"]["Row"];
export type Payment = Database["public"]["Tables"]["payments"]["Row"];
export type TravelDocument = Database["public"]["Tables"]["trip_documents"]["Row"];
export type Experience = Database["public"]["Tables"]["experiences"]["Row"];
export type Request = Database["public"]["Tables"]["experience_requests"]["Row"];
export type Journey = Trip & {
  bookings: Booking[];
  payments: Payment[];
  documents: TravelDocument[];
};
export type LockedJourney = Omit<Database["public"]["Functions"]["my_locked_trips"]["Returns"][number], "payment_link" | "start_date" | "end_date"> & {
  payment_link: string | null;
  start_date: string | null;
  end_date: string | null;
};
// A separately invoiced traveller owes their own invoices, not the shared invoice as well.
export function applicablePayments(payments: Payment[], clientId: string) {
  const own = payments.filter((p) => p.client_id === clientId);
  return own.length ? own : payments.filter((p) => p.client_id === null);
}
export type Portal = {
  name: string;
  email: string;
  journeys: Journey[];
  lockedJourneys: LockedJourney[];
  experiences: Experience[];
  requests: Request[];
};
export const categoryNames: Record<Booking["category"], string> = {
  flight: "Flight",
  accommodation: "Stay",
  excursion: "Experience",
  transfer: "Airport transfer",
  car_rental: "Rental car",
  chauffeur: "Private chauffeur",
  dining: "Dining",
  other: "Other",
};
export function dateLabel(date: string | null, long = false) {
  if (!date) return "To be confirmed";
  const d = new Date(date + "T12:00:00");
  return Number.isNaN(d.getTime())
    ? "To be confirmed"
    : new Intl.DateTimeFormat("en-US", {
        weekday: long ? "long" : undefined,
        month: "short",
        day: "numeric",
        year: long ? undefined : "numeric",
      }).format(d);
}
export const timeLabel = (time: string | null) => {
  if (!time) return "Time to be confirmed";
  const [hours, minutes] = time.split(":").map(Number);
  return hours === undefined ||
    minutes === undefined ||
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes)
    ? "Time to be confirmed"
    : `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
};
export function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      currencyDisplay: "code",
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}
export function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function daysUntil(date: string | null) {
  if (!date) return null;
  const a = Date.parse(date + "T00:00:00Z");
  const b = Date.parse(localDate() + "T00:00:00Z");
  return Number.isNaN(a) ? null : Math.round((a - b) / 86400000);
}
export function sortedBookings(items: Booking[]) {
  return [...items].sort(
    (a, b) =>
      (a.day_date ?? "9999").localeCompare(b.day_date ?? "9999") ||
      (a.start_time ?? "99").localeCompare(b.start_time ?? "99") ||
      a.sort_order - b.sort_order,
  );
}

export function experiencePrice(price: number | null, currency: string) {
  return typeof price === "number" && Number.isFinite(price) && price > 0
    ? `From ${formatMoney(price, currency)}`
    : "Price on request";
}
