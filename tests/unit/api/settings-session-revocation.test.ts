// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireUserMock,
  verifyPasswordMock,
  hashPasswordMock,
  userFindUniqueOrThrowMock,
  userUpdateMock,
  sessionDeleteManyMock,
  transactionMock,
  logAuditMock,
} = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  verifyPasswordMock: vi.fn(),
  hashPasswordMock: vi.fn().mockResolvedValue("new_hash"),
  userFindUniqueOrThrowMock: vi.fn(),
  userUpdateMock: vi.fn(),
  sessionDeleteManyMock: vi.fn(),
  transactionMock: vi.fn(),
  logAuditMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
  destroySession: vi.fn(),
  verifyPassword: verifyPasswordMock,
  hashPassword: hashPasswordMock,
}));

vi.mock("@/lib/audit", () => ({
  logAudit: logAuditMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUniqueOrThrow: userFindUniqueOrThrowMock,
      update: userUpdateMock,
    },
    session: { deleteMany: sessionDeleteManyMock },
    $transaction: transactionMock,
  },
}));

import { PATCH } from "@/app/api/settings/route";

describe("PATCH /api/settings password change session revocation", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1", sessionId: "sess_current" });
    verifyPasswordMock.mockReset();
    userFindUniqueOrThrowMock.mockReset();
    userUpdateMock.mockReset();
    sessionDeleteManyMock.mockReset();
    transactionMock.mockReset();
    logAuditMock.mockReset();
  });

  it("revokes all other active sessions atomically when password is changed", async () => {
    userFindUniqueOrThrowMock.mockResolvedValueOnce({ id: "user_1", passwordHash: "old_hash" });
    verifyPasswordMock.mockResolvedValueOnce(true);
    userUpdateMock.mockReturnValueOnce("updateOp");
    sessionDeleteManyMock.mockReturnValueOnce("deleteOp");
    transactionMock.mockResolvedValueOnce([]);

    const res = await PATCH(
      new NextRequest("http://localhost:3000/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          section: "password",
          data: { currentPassword: "OldPassword1", newPassword: "NewPassword2" },
        }),
      })
    );

    expect(res.status).toBe(200);
    expect(sessionDeleteManyMock).toHaveBeenCalledWith({
      where: { userId: "user_1", id: { not: "sess_current" } },
    });
    expect(transactionMock).toHaveBeenCalledTimes(1);
    expect(logAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "user_1", action: "PASSWORD_CHANGE" })
    );
  });
});
