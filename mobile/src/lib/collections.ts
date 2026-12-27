import type { Experience } from "./model";

export const SIGNATURE_COLLECTIONS = [
  "The Celebration Collection",
  "The Signature Arrival Collection",
  "The Island Collection",
  "The Worldwide Collection",
  "The Voyage Collection",
] as const;

export const REQUEST_NOTE =
  "Availability and pricing are confirmed personally by your concierge. A request is not a booking until your concierge confirms it.";

export function groupExperiences(experiences: Experience[]) {
  const groups = new Map<string, Experience[]>();
  for (const e of experiences) {
    if (!e.active) continue;
    const name = SIGNATURE_COLLECTIONS.find((c) => c === e.category) ?? "Additional experiences";
    const entries = groups.get(name) ?? [];
    entries.push(e);
    groups.set(name, entries);
  }
  return [...SIGNATURE_COLLECTIONS, "Additional experiences"]
    .filter((name) => groups.has(name))
    .map((name) => ({
      name,
      entries: groups.get(name)!.sort((a, b) =>
        a.created_at.localeCompare(b.created_at) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id)),
    }));
}
