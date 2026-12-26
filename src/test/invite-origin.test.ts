import { describe, expect, it } from "vitest";
import { approvedOrigin, PRIMARY_ORIGIN } from "@/lib/invite-origin";

describe("invitation link address", () => {
  it("keeps approved Golden Key Privé addresses", () => {
    expect(approvedOrigin("https://goldenkeyjourney.com")).toBe("https://goldenkeyjourney.com");
    expect(approvedOrigin("https://www.goldenkeyjourney.com/admin/clients")).toBe("https://www.goldenkeyjourney.com");
  });
  it("replaces any other address with the primary one", () => {
    for (const bad of ["https://evil.example", "https://goldenkeyjourney.com.evil.example", "http://goldenkeyjourney.com", "https://goldenkeyjourney.com@evil.example", "javascript:alert(1)", "not a url", "", undefined]) {
      expect(approvedOrigin(bad)).toBe(PRIMARY_ORIGIN);
    }
  });
});
