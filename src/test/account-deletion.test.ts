import { describe, expect, it } from "vitest";
import { canCompleteDeletion, canRequestDeletion, deletionConfirmationEmail, deletionRequestError, DELETION_DAYS } from "@/lib/account-deletion";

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
  it("keeps private documents only for a legitimate reason", () => {
    expect(canCompleteDeletion(true, undefined)).toBe(true);
    expect(canCompleteDeletion(false, undefined)).toBe(false);
    expect(canCompleteDeletion(false, "for my records")).toBe(false);
    expect(canCompleteDeletion(false, "dispute")).toBe(true);
  });
  it("tells the client in the confirmation when documents were kept, and why", () => {
    expect(deletionConfirmationEmail("27 December 2026", null).body).not.toContain("documents of your journey are kept");
    const body = deletionConfirmationEmail("27 December 2026", "dispute").body;
    expect(body).toContain("open dispute, claim or refund");
    expect(body).toContain("deletes them manually");
    expect(body).toContain("deletion is not automatic");
  });
  it("asks for the password again when the server did not see a recent confirmation", () => {
    expect(deletionRequestError({ message: "password_confirmation_required", code: "42501" })).toBe("Please enter your password again to confirm it is you.");
    expect(deletionRequestError({ message: "duplicate key", code: "23505" })).toBe("A deletion request is already waiting.");
    expect(deletionRequestError({ message: "anything else" })).toMatch(/could not be recorded/);
  });
});
