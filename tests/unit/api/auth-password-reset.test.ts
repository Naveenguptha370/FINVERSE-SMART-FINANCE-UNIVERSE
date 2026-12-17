// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  userFindUniqueMock,
  userFindFirstMock,
  userUpdateMock,
  sessionDeleteManyMock,
  transactionMock,
  logAuditMock,
} = vi.hoisted(() => ({
  userFindUniqueMock: vi.fn(),
  userFindFirstMock: vi.fn(),
  userUpdateMock: vi.fn(),
  sessionDeleteManyMock: vi.fn(),
  transactionMock: vi.fn(),
  logAuditMock: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: userFindUniqueMock,
      findFirst: userFindFirstMock,
      update: userUpdateMock,
    },
    session: {
      deleteMany: sessionDeleteManyMock,
    },
    $transaction: transactionMock,
  },
}));

vi.mock("@/lib/audit", () => ({
  logAudit: logAuditMock,
}));

import { POST as forgotPassword } from "@/app/api/auth/forgot-password/route";
import { POST as resetPassword } from "@/app/api/auth/reset-password/route";

describe("Password reset API routes", () => {
  beforeEach(() => {
    userFindUniqueMock.mockReset();
    userFindFirstMock.mockReset();
    userUpdateMock.mockReset();
    sessionDeleteManyMock.mockReset();
    transactionMock.mockReset();
    logAuditMock.mockReset();
  });

  it("returns generic 200 on forgot-password even when email does not exist", async () => {
    userFindUniqueMock.mockResolvedValueOnce(null);
    const req = new NextRequest("http://localhost:3000/api/auth/forgot-password", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "10.10.1.1" },
      body: JSON.stringify({ email: "nobody@example.com" }),
    });

    const res = await forgotPassword(req);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.message).toContain("If an account exists");
    expect(userUpdateMock).not.toHaveBeenCalled();
  });

  it("rejects invalid reset tokens and revokes sessions on valid password reset", async () => {
    userFindFirstMock.mockResolvedValueOnce(null);
    const invalidReq = new NextRequest("http://localhost:3000/api/auth/reset-password", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "10.10.1.2" },
      body: JSON.stringify({ token: "x".repeat(32), password: "NewPassword123" }),
    });
    const invalidRes = await resetPassword(invalidReq);
    expect(invalidRes.status).toBe(400);
    expect(await invalidRes.json()).toMatchObject({ code: "INVALID_TOKEN" });

    userFindFirstMock.mockResolvedValueOnce({ id: "user_1" });
    transactionMock.mockResolvedValueOnce([]);
    const validReq = new NextRequest("http://localhost:3000/api/auth/reset-password", {
      method: "POST",
      headers: { "content-type": "application/json", "x-real-ip": "10.10.1.3" },
      body: JSON.stringify({ token: "y".repeat(32), password: "NewPassword123" }),
    });
    const validRes = await resetPassword(validReq);
    expect(validRes.status).toBe(200);
    expect(transactionMock).toHaveBeenCalledTimes(1);
    expect(logAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user_1", action: "AUTH_PASSWORD_RESET" })
    );
  });
});
