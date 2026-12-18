import { describe, expect, it } from "vitest";
import {
  generateOpaqueToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from "@/lib/auth";

describe("FINVERSE auth token and password security", () => {
  it("hashes opaque tokens deterministically using SHA-256", () => {
    const token = generateOpaqueToken(24);
    expect(token).toHaveLength(48);
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).toHaveLength(64);
    expect(hashToken("a")).not.toBe(hashToken("b"));
  });

  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await hashPassword("StrongPass123");
    expect(hash).not.toBe("StrongPass123");
    expect(await verifyPassword("StrongPass123", hash)).toBe(true);
    expect(await verifyPassword("WrongPass123", hash)).toBe(false);
  });
});
