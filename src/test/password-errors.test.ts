import { describe, expect, it } from "vitest";
import { passwordErrorMessage } from "@/lib/password-errors";

describe("password page messages", () => {
  it("asks for a different password when the new one equals the current one", () => {
    expect(passwordErrorMessage({ code: "same_password", status: 422 })).toMatch(/different from your current one/);
  });
  it("asks for a stronger password when it is refused as weak", () => {
    expect(passwordErrorMessage({ code: "weak_password", status: 422 })).toMatch(/stronger password/);
  });
  it("says the link has expired only when the session is missing or ended", () => {
    expect(passwordErrorMessage({ name: "AuthSessionMissingError" })).toMatch(/link has expired/);
    expect(passwordErrorMessage({ status: 401 })).toMatch(/link has expired/);
    expect(passwordErrorMessage({ code: "same_password", status: 422 })).not.toMatch(/expired/);
    expect(passwordErrorMessage({ status: 500 })).not.toMatch(/expired/);
  });
});
