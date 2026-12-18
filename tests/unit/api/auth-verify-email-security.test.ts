// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { findFirstMock, updateMock } = vi.hoisted(() => ({
  findFirstMock: vi.fn(),
  updateMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findFirst: findFirstMock,
      update: updateMock,
    },
  },
}));

import { POST } from "@/app/api/auth/verify-email/route";

describe("POST /api/auth/verify-email CSRF and rate-limit hardening", () => {
  beforeEach(() => {
    findFirstMock.mockReset();
    updateMock.mockReset();
  });

  it("rejects cross-origin verification requests with 403 CSRF_REJECTED", async () => {
    const res = await POST(
      new NextRequest("http://localhost:3000/api/auth/verify-email", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://attacker.example",
          host: "localhost:3000",
          "x-real-ip": "198.51.100.220",
        },
        body: JSON.stringify({ token: "valid_length_token_12345" }),
      })
    );

    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: "CSRF_REJECTED" });
  });
});
