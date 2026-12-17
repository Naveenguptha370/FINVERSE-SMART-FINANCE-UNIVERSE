// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireUserMock,
  destroySessionMock,
  verifyPasswordMock,
  hashPasswordMock,
  userFindUniqueOrThrowMock,
  userUpdateMock,
  userDeleteMock,
  prefUpsertMock,
  sessionFindManyMock,
  logAuditMock,
} = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  destroySessionMock: vi.fn(),
  verifyPasswordMock: vi.fn(),
  hashPasswordMock: vi.fn().mockResolvedValue("new_hash"),
  userFindUniqueOrThrowMock: vi.fn(),
  userUpdateMock: vi.fn(),
  userDeleteMock: vi.fn(),
  prefUpsertMock: vi.fn(),
  sessionFindManyMock: vi.fn(),
  logAuditMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
  destroySession: destroySessionMock,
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
      delete: userDeleteMock,
    },
    userPreference: { upsert: prefUpsertMock },
    session: { findMany: sessionFindManyMock },
  },
}));

import { DELETE, GET, PATCH } from "@/app/api/settings/route";

describe("Settings API route (/api/settings)", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1", sessionId: "sess_1" });
    destroySessionMock.mockReset();
    verifyPasswordMock.mockReset();
    userFindUniqueOrThrowMock.mockReset();
    userUpdateMock.mockReset();
    userDeleteMock.mockReset();
    prefUpsertMock.mockReset();
    sessionFindManyMock.mockReset();
    logAuditMock.mockReset();
  });

  it("returns profile, active sessions, and currentSessionId on GET", async () => {
    userFindUniqueOrThrowMock.mockResolvedValueOnce({
      id: "user_1",
      name: "Alex",
      monthlyIncomeTarget: "5000",
    });
    sessionFindManyMock.mockResolvedValueOnce([{ id: "sess_1" }]);

    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.user.monthlyIncomeTarget).toBe(5000);
    expect(body.currentSessionId).toBe("sess_1");
  });

  it("handles profile, preferences, password change, and unknown sections on PATCH", async () => {
    const profileRes = await PATCH(
      new NextRequest("http://localhost:3000/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          section: "profile",
          data: { name: "Alex Mercer", baseCurrency: "USD", monthlyIncomeTarget: 6000 },
        }),
      })
    );
    expect(profileRes.status).toBe(200);
    expect(logAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({ action: "PROFILE_UPDATE" })
    );

    userFindUniqueOrThrowMock.mockResolvedValueOnce({ id: "user_1", passwordHash: "old_hash" });
    verifyPasswordMock.mockResolvedValueOnce(false);
    const badPwRes = await PATCH(
      new NextRequest("http://localhost:3000/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          section: "password",
          data: { currentPassword: "Wrong", newPassword: "NewPassword1" },
        }),
      })
    );
    expect(badPwRes.status).toBe(400);
    expect(await badPwRes.json()).toMatchObject({ code: "INVALID_PASSWORD" });

    const unknownRes = await PATCH(
      new NextRequest("http://localhost:3000/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ section: "unknown", data: {} }),
      })
    );
    expect(unknownRes.status).toBe(400);
    expect(await unknownRes.json()).toMatchObject({ code: "INVALID_SECTION" });
  });

  it("deletes user account and destroys session on DELETE", async () => {
    userDeleteMock.mockResolvedValueOnce({ id: "user_1" });
    const res = await DELETE(
      new NextRequest("http://localhost:3000/api/settings", { method: "DELETE" })
    );
    expect(res.status).toBe(200);
    expect(userDeleteMock).toHaveBeenCalledWith({ where: { id: "user_1" } });
    expect(destroySessionMock).toHaveBeenCalledTimes(1);
  });
});
