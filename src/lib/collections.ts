import { fmtMoney, type Experience } from "@/lib/trip-utils";

/** Golden Key Concierge's Signature Collections, in display order. Stored in experiences.category. */
export const COLLECTIONS = [
  { name: "The Celebration Collection", tagline: "Birthdays, anniversaries and occasions worth marking." },
  { name: "The Signature Arrival Collection", tagline: "From the aircraft door to your front door." },
  { name: "The Island Collection", tagline: "St. Maarten and its neighbours, arranged around you." },
  { name: "The Worldwide Collection", tagline: "Flights, stays and complete journeys, anywhere." },
  { name: "The Voyage Collection", tagline: "Cruises and sailings, planned personally." },
] as const;

export const COLLECTION_NAMES: readonly string[] = COLLECTIONS.map((c) => c.name);
export const OTHER_GROUP = "Other experiences";
export const PRICE_ON_REQUEST = "Price on request";
export const CONFIRMATION_NOTE =
  "Availability and pricing are confirmed personally by your concierge. A request is not a booking until your concierge confirms it.";

/** No price, or a price of zero, is never shown as a number. */
export function priceLabel(price: number | string | null | undefined, currency: string) {
  const n = price == null || price === "" ? 0 : Number(price);
  if (!Number.isFinite(n) || n <= 0) return PRICE_ON_REQUEST;
  return `From ${fmtMoney(n, currency)}`;
}

export function isInCollection(e: Pick<Experience, "category">) {
  return COLLECTION_NAMES.includes(e.category);
}

export type CollectionGroup = { name: string; tagline: string; items: Experience[] };

/** Groups experiences by Signature Collection in the fixed order; anything else goes last under "Other experiences". Empty groups are dropped. */
export function groupByCollection(list: readonly Experience[]): CollectionGroup[] {
  const sorted = [...list].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const groups: CollectionGroup[] = COLLECTIONS.map((c) => ({ name: c.name, tagline: c.tagline, items: sorted.filter((e) => e.category === c.name) }));
  const rest = sorted.filter((e) => !isInCollection(e));
  if (rest.length) groups.push({ name: OTHER_GROUP, tagline: "", items: rest });
  return groups.filter((g) => g.items.length > 0);
}
