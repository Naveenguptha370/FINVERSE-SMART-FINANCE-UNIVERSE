// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    session: {
      create: vi.fn(),
      findUnique: vi.fn(),
      deleteMany: vi.fn(),
    },
  },
}));

import {
  generateOpaqueToken,
  hashPassword,
  hashToken,
  signSessionJwt,
  verifyPassword,
  verifySessionJwt,
} from "@/lib/auth";

describe("FINVERSE auth & cryptographic utilities", () => {
  it("produces deterministic 64-character SHA-256 hex digests in hashToken", () => {
    const digestA = hashToken("sample-opaque-token");
    const digestB = hashToken("sample-opaque-token");
    const digestC = hashToken("different-token");

    expect(digestA).toMatch(/^[a-f0-9]{64}$/);
    expect(digestA).toBe(digestB);
    expect(digestA).not.toBe(digestC);
  });

  it("generates unique random hex tokens of requested byte length", () => {
    const token16 = generateOpaqueToken(16);
    const token32A = generateOpaqueToken(32);
    const token32B = generateOpaqueToken(32);

    expect(token16).toMatch(/^[a-f0-9]{32}$/);
    expect(token32A).toMatch(/^[a-f0-9]{64}$/);
    expect(token32A).not.toBe(token32B);
  });

  it("hashes and verifies passwords using bcrypt", async () => {
    const hash = await hashPassword("FinverseStrong99!");
    expect(hash).not.toBe("FinverseStrong99!");
    expect(await verifyPassword("FinverseStrong99!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword1!", hash)).toBe(false);
  });

  it("signs and verifies valid session JWTs and rejects tampered or expired tokens", async () => {
    const future = new Date(Date.now() + 60 * 60 * 1000);
    const jwt = await signSessionJwt("sess_123", "user_456", future);

    const payload = await verifySessionJwt(jwt);
    expect(payload).toEqual({ sid: "sess_123", uid: "user_456" });

    const tampered = `${jwt.slice(0, -4)}abcd`;
    expect(await verifySessionJwt(tampered)).toBeNull();
    expect(await verifySessionJwt("not.a.jwt")).toBeNull();

    const past = new Date(Date.now() - 60 * 1000);
    const expiredJwt = await signSessionJwt("sess_old", "user_456", past);
    expect(await verifySessionJwt(expiredJwt)).toBeNull();
  });
});
