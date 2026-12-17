// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, findManyMock, updateManyMock, findFirstMock, updateMock, deleteMock } =
  vi.hoisted(() => ({
    requireUserMock: vi.fn(),
    findManyMock: vi.fn(),
    updateManyMock: vi.fn(),
    findFirstMock: vi.fn(),
    updateMock: vi.fn(),
    deleteMock: vi.fn(),
  }));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    notification: {
      findMany: findManyMock,
      updateMany: updateManyMock,
      findFirst: findFirstMock,
      update: updateMock,
      delete: deleteMock,
    },
  },
}));

import { GET, PATCH as markAllRead } from "@/app/api/notifications/route";
import { DELETE, PATCH as markOneRead } from "@/app/api/notifications/[id]/route";

describe("Notifications API routes", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    findManyMock.mockReset();
    updateManyMock.mockReset();
    findFirstMock.mockReset();
    updateMock.mockReset();
    deleteMock.mockReset();
  });

  it("lists notifications with unread count and marks all read", async () => {
    findManyMock.mockResolvedValueOnce([
      { id: "n1", isRead: false },
      { id: "n2", isRead: true },
      { id: "n3", isRead: false },
    ]);

    const getRes = await GET();
    const getBody = await getRes.json();
    expect(getRes.status).toBe(200);
    expect(getBody.unreadCount).toBe(2);

    updateManyMock.mockResolvedValueOnce({ count: 2 });
    const patchRes = await markAllRead(
      new NextRequest("http://localhost:3000/api/notifications", { method: "PATCH" })
    );
    expect(patchRes.status).toBe(200);
    expect(updateManyMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user_1", isRead: false } })
    );
  });

  it("enforces ownership on PATCH and DELETE /api/notifications/[id]", async () => {
    findFirstMock.mockResolvedValueOnce(null);
    const missingRes = await markOneRead(
      new NextRequest("http://localhost:3000/api/notifications/n99", { method: "PATCH" }),
      { params: Promise.resolve({ id: "n99" }) }
    );
    expect(missingRes.status).toBe(404);

    findFirstMock.mockResolvedValueOnce({ id: "n1", userId: "user_1" });
    updateMock.mockResolvedValueOnce({ id: "n1", isRead: true });
    const okPatch = await markOneRead(
      new NextRequest("http://localhost:3000/api/notifications/n1", { method: "PATCH" }),
      { params: Promise.resolve({ id: "n1" }) }
    );
    expect(okPatch.status).toBe(200);

    findFirstMock.mockResolvedValueOnce({ id: "n1", userId: "user_1" });
    deleteMock.mockResolvedValueOnce({ id: "n1" });
    const okDelete = await DELETE(
      new NextRequest("http://localhost:3000/api/notifications/n1", { method: "DELETE" }),
      { params: Promise.resolve({ id: "n1" }) }
    );
    expect(okDelete.status).toBe(200);
  });
});
