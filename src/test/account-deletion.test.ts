import { describe, expect, it } from "vitest";
import { canRequestDeletion, DELETION_DAYS } from "@/lib/account-deletion";

describe("account deletion requests", () => {
  it("lets a client ask when nothing is waiting", () => {
    expect(canRequestDeletion(null, false)).toBe(true);
    expect(canRequestDeletion("withdrawn", false)).toBe(true);
    expect(canRequestDeletion("declined", false)).toBe(true);
  });
  it("does not allow a second request while one is pending", () => {
    expect(canRequestDeletion("pending", false)).toBe(false);
  });
  it("never offers the request to administrators", () => {
    expect(canRequestDeletion(null, true)).toBe(false);
  });
  it("promises completion within 30 days", () => {
    expect(DELETION_DAYS).toBe(30);
  });
});
