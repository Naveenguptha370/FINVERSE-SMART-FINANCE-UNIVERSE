// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

const { requireUserMock, getCurrentUserMock, destroySessionMock, logAuditMock } = vi.hoisted(
  () => ({
    requireUserMock: vi.fn(),
    getCurrentUserMock: vi.fn(),
    destroySessionMock: vi.fn(),
    logAuditMock: vi.fn(),
  })
);

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
  getCurrentUser: getCurrentUserMock,
  destroySession: destroySessionMock,
}));

vi.mock("@/lib/audit", () => ({
  logAudit: logAuditMock,
}));

import { GET as getMe } from "@/app/api/auth/me/route";
import { POST as postLogout } from "@/app/api/auth/logout/route";

describe("Auth session API routes (/api/auth/me & /api/auth/logout)", () => {
  beforeEach(() => {
    requireUserMock.mockReset();
    getCurrentUserMock.mockReset();
    destroySessionMock.mockReset();
    logAuditMock.mockReset();
  });

  it("returns authenticated user from GET /api/auth/me and 401 when signed out", async () => {
    requireUserMock.mockResolvedValueOnce({ id: "u1", email: "a@b.com", name: "Alex" });
    const okRes = await getMe();
    expect(okRes.status).toBe(200);
    expect(await okRes.json()).toEqual({ user: { id: "u1", email: "a@b.com", name: "Alex" } });

    requireUserMock.mockRejectedValueOnce(
      new AppError("Authentication required.", 401, "UNAUTHORIZED")
    );
    const unauthRes = await getMe();
    expect(unauthRes.status).toBe(401);
    expect(await unauthRes.json()).toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("destroys session, records AUTH_LOGOUT audit log, and rejects cross-origin logout", async () => {
    getCurrentUserMock.mockResolvedValueOnce({ id: "u1", sessionId: "s1" });
    destroySessionMock.mockResolvedValueOnce(undefined);
    logAuditMock.mockResolvedValueOnce(undefined);

    const req = new NextRequest("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: { origin: "http://localhost:3000", host: "localhost:3000" },
    });
    const res = await postLogout(req);
    expect(res.status).toBe(200);
    expect(destroySessionMock).toHaveBeenCalledTimes(1);
    expect(logAuditMock).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "u1", action: "AUTH_LOGOUT", entityId: "s1" })
    );

    const csrfReq = new NextRequest("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: { origin: "https://evil.example", host: "localhost:3000" },
    });
    const csrfRes = await postLogout(csrfReq);
    expect(csrfRes.status).toBe(403);
    expect(await csrfRes.json()).toMatchObject({ code: "CSRF_REJECTED" });
  });
});
