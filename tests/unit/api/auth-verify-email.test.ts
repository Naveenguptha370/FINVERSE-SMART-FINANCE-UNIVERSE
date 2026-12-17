// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { findFirstMock, updateMock, hashTokenMock } = vi.hoisted(() => ({
  findFirstMock: vi.fn(),
  updateMock: vi.fn(),
  hashTokenMock: vi.fn((t: string) => `hash_${t}`),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findFirst: findFirstMock,
      update: updateMock,
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  hashToken: hashTokenMock,
}));

import { POST } from "@/app/api/auth/verify-email/route";

describe("POST /api/auth/verify-email", () => {
  beforeEach(() => {
    findFirstMock.mockReset();
    updateMock.mockReset();
    hashTokenMock.mockClear();
  });

  it("rejects short tokens and invalid or expired tokens", async () => {
    const shortRes = await POST(
      new NextRequest("http://localhost:3000/api/auth/verify-email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: "short" }),
      })
    );
    expect(shortRes.status).toBe(400);
    expect(await shortRes.json()).toMatchObject({ code: "VALIDATION_ERROR" });

    findFirstMock.mockResolvedValueOnce(null);
    const missingRes = await POST(
      new NextRequest("http://localhost:3000/api/auth/verify-email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: "valid_length_token_12345" }),
      })
    );
    expect(missingRes.status).toBe(400);
    expect(await missingRes.json()).toMatchObject({ code: "INVALID_TOKEN" });
  });

  it("marks email verified and clears verification token fields", async () => {
    findFirstMock.mockResolvedValueOnce({ id: "user_1" });
    updateMock.mockResolvedValueOnce({ id: "user_1", emailVerified: true });

    const res = await POST(
      new NextRequest("http://localhost:3000/api/auth/verify-email", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: "valid_length_token_12345" }),
      })
    );

    expect(res.status).toBe(200);
    expect(hashTokenMock).toHaveBeenCalledWith("valid_length_token_12345");
    expect(updateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "user_1" },
        data: expect.objectContaining({
          emailVerified: true,
          emailVerifyToken: null,
          emailVerifyExpiry: null,
        }),
      })
    );
  });
});
