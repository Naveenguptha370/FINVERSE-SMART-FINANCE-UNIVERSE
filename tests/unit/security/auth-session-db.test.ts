// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookiesMock, sessionFindUniqueMock, sessionDeleteManyMock } = vi.hoisted(() => ({
  cookiesMock: vi.fn(),
  sessionFindUniqueMock: vi.fn(),
  sessionDeleteManyMock: vi.fn(),
}));

vi.mock("next/headers", () => ({
  cookies: cookiesMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    session: {
      findUnique: sessionFindUniqueMock,
      deleteMany: sessionDeleteManyMock,
    },
  },
}));

import { destroySession, getCurrentUser, requireUser, signSessionJwt } from "@/lib/auth";

describe("DB-backed session validation in auth helpers", () => {
  beforeEach(() => {
    cookiesMock.mockReset();
    sessionFindUniqueMock.mockReset();
    sessionDeleteManyMock.mockReset();
  });

  it("returns null and throws 401 when session cookie or DB record is missing or expired", async () => {
    cookiesMock.mockResolvedValue({ get: () => undefined, delete: vi.fn() });
    expect(await getCurrentUser()).toBeNull();
    await expect(requireUser()).rejects.toMatchObject({ statusCode: 401, code: "UNAUTHORIZED" });

    const jwt = await signSessionJwt("sess_1", "user_1", new Date(Date.now() + 60_000));
    cookiesMock.mockResolvedValue({ get: () => ({ value: jwt }), delete: vi.fn() });
    sessionFindUniqueMock.mockResolvedValueOnce({
      id: "sess_1",
      userId: "user_1",
      expiresAt: new Date(Date.now() - 1000),
      user: { id: "user_1", role: "USER" },
    });
    expect(await getCurrentUser()).toBeNull();
  });

  it("returns AuthenticatedUser for valid active session and deletes session on destroySession", async () => {
    const jwt = await signSessionJwt("sess_2", "user_2", new Date(Date.now() + 60_000));
    const deleteCookie = vi.fn();
    cookiesMock.mockResolvedValue({ get: () => ({ value: jwt }), delete: deleteCookie });
    sessionFindUniqueMock.mockResolvedValueOnce({
      id: "sess_2",
      userId: "user_2",
      expiresAt: new Date(Date.now() + 60_000),
      user: {
        id: "user_2",
        email: "admin@finverse.app",
        name: "Admin",
        role: "ADMIN",
        baseCurrency: "USD",
        emailVerified: true,
        onboardingCompleted: true,
        avatarUrl: null,
      },
    });

    const user = await getCurrentUser();
    expect(user).toMatchObject({ id: "user_2", role: "ADMIN", sessionId: "sess_2" });

    sessionDeleteManyMock.mockResolvedValueOnce({ count: 1 });
    await destroySession();
    expect(sessionDeleteManyMock).toHaveBeenCalledWith({ where: { id: "sess_2" } });
    expect(deleteCookie).toHaveBeenCalledWith("finverse_session");
  });
});
