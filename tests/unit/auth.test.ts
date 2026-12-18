// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  generateOpaqueToken,
  hashPassword,
  hashToken,
  isSessionExpired,
  signSessionJwt,
  verifyPassword,
  verifySessionJwt,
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

  it("signs and verifies session JWTs while rejecting tampered or expired tokens", async () => {
    const expires = new Date(Date.now() + 60_000);
    const jwt = await signSessionJwt("sess_1", "user_1", expires);
    const payload = await verifySessionJwt(jwt);
    expect(payload).toEqual({ sid: "sess_1", uid: "user_1" });

    const tampered = `${jwt.slice(0, -4)}xxxx`;
    expect(await verifySessionJwt(tampered)).toBeNull();

    const expiredJwt = await signSessionJwt("sess_2", "user_2", new Date(Date.now() - 10_000));
    expect(await verifySessionJwt(expiredJwt)).toBeNull();
  });

  it("evaluates session expiration boundaries accurately", () => {
    const now = new Date("2026-06-01T12:00:00Z");
    expect(isSessionExpired(new Date("2026-06-01T12:00:00Z"), now)).toBe(true);
    expect(isSessionExpired(new Date("2026-06-01T11:59:59Z"), now)).toBe(true);
    expect(isSessionExpired(new Date("2026-06-01T12:00:01Z"), now)).toBe(false);
  });
});
