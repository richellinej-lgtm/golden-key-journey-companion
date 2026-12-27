import { describe, expect, it } from "vitest";
import { COLLECTION_NAMES, groupByCollection, priceLabel } from "@/lib/collections";
import type { Experience } from "@/lib/trip-utils";

const exp = (title: string, category: string, created_at: string): Experience => ({
  id: title, title, category, created_at, destination: "St. Maarten", description: null, image_url: null, price_from: null, currency: "USD", active: true,
});

describe("priceLabel", () => {
  it("shows Price on request when no price is set", () => {
    expect(priceLabel(null, "USD")).toBe("Price on request");
    expect(priceLabel(0, "USD")).toBe("Price on request");
    expect(priceLabel("", "USD")).toBe("Price on request");
  });
  it("shows an administrator's price", () => {
    expect(priceLabel(450, "USD")).toBe("From $450");
  });
});

describe("groupByCollection", () => {
  it("has the five Signature Collections in order", () => {
    expect(COLLECTION_NAMES).toEqual([
      "The Celebration Collection", "The Signature Arrival Collection", "The Island Collection", "The Worldwide Collection", "The Voyage Collection",
    ]);
  });
  it("orders groups by collection and keeps other entries last", () => {
    const groups = groupByCollection([
      exp("Sample", "Sea", "2026-01-01"),
      exp("Luxury Cruises", "The Voyage Collection", "2026-01-03"),
      exp("Anniversary", "The Celebration Collection", "2026-01-05"),
      exp("Birthday", "The Celebration Collection", "2026-01-04"),
    ]);
    expect(groups.map((g) => g.name)).toEqual(["The Celebration Collection", "The Voyage Collection", "Other experiences"]);
    expect(groups[0]?.items.map((e) => e.title)).toEqual(["Birthday", "Anniversary"]);
  });
});
