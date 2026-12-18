// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { findUniqueMock, verifyPasswordMock, createSessionMock, logAuditMock } = vi.hoisted(() => ({
  findUniqueMock: vi.fn(),
  verifyPasswordMock: vi.fn(),
  createSessionMock: vi.fn(),
  logAuditMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: findUniqueMock,
    },
  },
}));

vi.mock("@/lib/auth", () => ({
  verifyPassword: verifyPasswordMock,
  createSession: createSessionMock,
}));

vi.mock("@/lib/audit", () => ({
  logAudit: logAuditMock,
}));

import { POST } from "@/app/api/auth/login/route";

describe("POST /api/auth/login", () => {
  beforeEach(() => {
    findUniqueMock.mockReset();
    verifyPasswordMock.mockReset();
    createSessionMock.mockReset();
    logAuditMock.mockReset();
  });

  it("rejects unknown email and records AUTH_LOGIN_FAILED for wrong password", async () => {
    findUniqueMock.mockResolvedValueOnce(null);
    const missingRes = await POST(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "198.51.100.10" },
        body: JSON.stringify({ email: "nobody@example.com", password: "Password123" }),
      })
    );
    expect(missingRes.status).toBe(401);
    expect(await missingRes.json()).toMatchObject({ code: "INVALID_CREDENTIALS" });

    findUniqueMock.mockResolvedValueOnce({
      id: "user_1",
      email: "alex@example.com",
      passwordHash: "hashed",
    });
    verifyPasswordMock.mockResolvedValueOnce(false);
    const badPwRes = await POST(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "198.51.100.11" },
        body: JSON.stringify({ email: "alex@example.com", password: "WrongPassword" }),
      })
    );
    expect(badPwRes.status).toBe(401);
    expect(logAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user_1", action: "AUTH_LOGIN_FAILED" })
    );
  });

  it("creates session and logs AUTH_LOGIN on valid credentials", async () => {
    findUniqueMock.mockResolvedValueOnce({
      id: "user_1",
      email: "alex@example.com",
      name: "Alex",
      role: "USER",
      baseCurrency: "USD",
      emailVerified: true,
      onboardingCompleted: true,
      passwordHash: "hashed",
    });
    verifyPasswordMock.mockResolvedValueOnce(true);
    createSessionMock.mockResolvedValueOnce({ sessionId: "sess_1" });

    const res = await POST(
      new NextRequest("http://localhost:3000/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "198.51.100.12" },
        body: JSON.stringify({ email: "alex@example.com", password: "Password123" }),
      })
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.user.email).toBe("alex@example.com");
    expect(createSessionMock).toHaveBeenCalledWith("user_1", expect.any(Object));
    expect(logAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user_1", action: "AUTH_LOGIN" })
    );
  });
});
