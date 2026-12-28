import { differenceInCalendarDays, format, parseISO } from "date-fns";
import type { Database } from "@/integrations/supabase/types";

export type Trip = Database["public"]["Tables"]["trips"]["Row"];
export type Item = Database["public"]["Tables"]["itinerary_items"]["Row"];
export type Payment = Database["public"]["Tables"]["payments"]["Row"];
export type Doc = Database["public"]["Tables"]["trip_documents"]["Row"];
export type Experience = Database["public"]["Tables"]["experiences"]["Row"];
export type Category = Database["public"]["Enums"]["item_category"];

export const CATEGORY_LABEL: Record<Category, string> = {
  flight: "Flight",
  accommodation: "Accommodation",
  excursion: "Excursion",
  transfer: "Airport transfer",
  car_rental: "Rental car",
  chauffeur: "Private chauffeur",
  dining: "Dining",
  other: "Experience",
};
export const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[];

export function fmtDate(d: string | null, pattern = "EEE d MMM yyyy") {
  return d ? format(parseISO(d), pattern) : "Date to be confirmed";
}
export function fmtRange(a: string | null, b: string | null) {
  if (!a) return "Dates to be confirmed";
  return `${format(parseISO(a), "d MMM")} – ${b ? format(parseISO(b), "d MMM yyyy") : ""}`;
}
export function fmtTime(t: string | null) {
  return t ? t.slice(0, 5) : "";
}
export function fmtMoney(n: number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
}

/** Days until a trip starts; negative once it has started. */
export function daysUntil(start: string | null, today: Date = new Date()) {
  if (!start) return null;
  return differenceInCalendarDays(parseISO(start), today);
}

/** A trip is past once its end date (or start date) is before today. */
export function isPastTrip(t: Pick<Trip, "start_date" | "end_date">, today: Date = new Date()) {
  const end = t.end_date ?? t.start_date;
  if (!end) return false;
  return differenceInCalendarDays(parseISO(end), today) < 0;
}

export function outstanding(p: Pick<Payment, "amount" | "amount_paid" | "status"> & { cancelled_at?: string | null }) {
  return p.status === "paid" || p.cancelled_at ? 0 : Math.max(0, Number(p.amount) - Number(p.amount_paid));
}

/** Invoices that count in business totals: those of fictional test journeys are left out. */
export function businessInvoices<P extends { trip_id: string }>(invoices: readonly P[], journeys: readonly { id: string; is_test: boolean }[]): P[] {
  const test = new Set(journeys.filter((j) => j.is_test).map((j) => j.id));
  return invoices.filter((p) => !test.has(p.trip_id));
}

/** Group items by day, undated items last. */
export function groupByDay(items: Item[]) {
  const map = new Map<string, Item[]>();
  const sorted = [...items].sort((a, b) =>
    (a.day_date ?? "9999").localeCompare(b.day_date ?? "9999") ||
    (a.start_time ?? "").localeCompare(b.start_time ?? "") ||
    a.sort_order - b.sort_order,
  );
  for (const it of sorted) {
    const k = it.day_date ?? "unscheduled";
    map.set(k, [...(map.get(k) ?? []), it]);
  }
  return [...map.entries()];
}

/** Golden Key Concierge WhatsApp Business number, used when a journey has no dedicated concierge number. */
export const DEFAULT_CONCIERGE_WHATSAPP = "17215840828";
/** General concierge contact, shown to clients whether or not a journey is open to them yet. */
export const CONCIERGE_WHATSAPP_LINK = `https://wa.me/${DEFAULT_CONCIERGE_WHATSAPP}`;

/** A journey's dedicated concierge number wins; a blank one falls back to the default. */
export function whatsappLink(number: string | null, text: string) {
  const n = (number ?? "").replace(/\D/g, "") || DEFAULT_CONCIERGE_WHATSAPP;
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}
