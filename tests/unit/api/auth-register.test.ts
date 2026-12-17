// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  findUniqueMock,
  transactionMock,
  createSessionMock,
  hashPasswordMock,
  generateOpaqueTokenMock,
  hashTokenMock,
  logAuditMock,
} = vi.hoisted(() => ({
  findUniqueMock: vi.fn(),
  transactionMock: vi.fn(),
  createSessionMock: vi.fn(),
  hashPasswordMock: vi.fn().mockResolvedValue("hashed_pw"),
  generateOpaqueTokenMock: vi.fn().mockReturnValue("raw_verify_token"),
  hashTokenMock: vi.fn().mockReturnValue("hashed_verify_token"),
  logAuditMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: findUniqueMock },
    $transaction: transactionMock,
  },
}));

vi.mock("@/lib/auth", () => ({
  createSession: createSessionMock,
  hashPassword: hashPasswordMock,
  generateOpaqueToken: generateOpaqueTokenMock,
  hashToken: hashTokenMock,
}));

vi.mock("@/lib/audit", () => ({
  logAudit: logAuditMock,
}));

import { POST } from "@/app/api/auth/register/route";

describe("POST /api/auth/register", () => {
  beforeEach(() => {
    findUniqueMock.mockReset();
    transactionMock.mockReset();
    createSessionMock.mockReset();
    logAuditMock.mockReset();
  });

  it("rejects duplicate emails with 409 EMAIL_EXISTS", async () => {
    findUniqueMock.mockResolvedValueOnce({ id: "existing_1" });
    const res = await POST(
      new NextRequest("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "198.51.100.20" },
        body: JSON.stringify({
          name: "Alex Mercer",
          email: "alex@example.com",
          password: "Password123",
          baseCurrency: "USD",
        }),
      })
    );
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ code: "EMAIL_EXISTS" });
  });

  it("creates user, seeds default categories, starts session, and logs AUTH_REGISTER", async () => {
    findUniqueMock.mockResolvedValueOnce(null);
    const txUserCreate = vi.fn().mockResolvedValue({
      id: "u_new",
      email: "alex@example.com",
      name: "Alex Mercer",
      role: "USER",
      baseCurrency: "USD",
      emailVerified: false,
      onboardingCompleted: false,
    });
    const txCatCreateMany = vi.fn().mockResolvedValue({ count: 19 });
    const txNotifCreate = vi.fn().mockResolvedValue({ id: "n_welcome" });

    transactionMock.mockImplementationOnce(async (fn) =>
      fn({
        user: { create: txUserCreate },
        category: { createMany: txCatCreateMany },
        notification: { create: txNotifCreate },
      })
    );

    const res = await POST(
      new NextRequest("http://localhost:3000/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json", "x-real-ip": "198.51.100.21" },
        body: JSON.stringify({
          name: "Alex Mercer",
          email: "alex@example.com",
          password: "Password123",
          baseCurrency: "USD",
        }),
      })
    );

    expect(res.status).toBe(201);
    expect(txCatCreateMany).toHaveBeenCalledTimes(1);
    expect(txNotifCreate).toHaveBeenCalledTimes(1);
    expect(createSessionMock).toHaveBeenCalledWith("u_new", expect.any(Object));
    expect(logAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "u_new", action: "AUTH_REGISTER" })
    );
  });
});
