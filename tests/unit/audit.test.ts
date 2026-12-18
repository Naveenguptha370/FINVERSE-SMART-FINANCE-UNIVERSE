import { describe, expect, it } from "vitest";
import { sanitizeAuditMetadata } from "@/lib/audit";

describe("FINVERSE audit log sanitization", () => {
  it("redacts sensitive credential keys case-insensitively", () => {
    const sanitized = sanitizeAuditMetadata({
      email: "alex@example.com",
      password: "Password123",
      token: "opaque_secret_token",
      Authorization: "Bearer xyz",
      actionSource: "web",
      ignored: undefined,
    });

    expect(sanitized).toEqual({
      email: "alex@example.com",
      password: "[REDACTED]",
      token: "[REDACTED]",
      Authorization: "[REDACTED]",
      actionSource: "web",
    });
  });

  it("returns undefined when metadata is omitted", () => {
    expect(sanitizeAuditMetadata(undefined)).toBeUndefined();
  });
});
