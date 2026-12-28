import { describe, expect, it } from "vitest";
import { photoPath, unusedPhotoPaths } from "@/lib/trip-photos";

const T = "e0000000-0000-4000-8000-0000000000e1";
const a = `private:${T}/photos/1-a.jpg`;
const b = `private:${T}/photos/2-b.jpg`;

describe("removing photos that are no longer used", () => {
  it("removes a photo no reservation or cover uses", () => {
    expect(unusedPhotoPaths([a], [])).toEqual([`${T}/photos/1-a.jpg`]);
  });
  it("keeps a photo another reservation or a copied journey still uses", () => {
    expect(unusedPhotoPaths([a, b], [a])).toEqual([`${T}/photos/2-b.jpg`]);
    expect(unusedPhotoPaths([a], [a, a])).toEqual([]);
  });
  it("never touches public images, documents or anything outside a journey's photos", () => {
    expect(photoPath("https://example.com/x.jpg")).toBeNull();
    expect(photoPath("/images/villa.jpg")).toBeNull();
    expect(photoPath(`private:${T}/docs/voucher.pdf`)).toBeNull();
    expect(photoPath(`private:${T}/photos/../docs/voucher.pdf`)).toBeNull();
    expect(photoPath(null)).toBeNull();
    expect(unusedPhotoPaths([null, undefined, "https://example.com/x.jpg"], [])).toEqual([]);
  });
});
