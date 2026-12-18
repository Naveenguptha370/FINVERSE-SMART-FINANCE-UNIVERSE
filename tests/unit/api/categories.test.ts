// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, findManyMock, createMock } = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  findManyMock: vi.fn(),
  createMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    category: {
      findMany: findManyMock,
      create: createMock,
    },
  },
}));

import { GET, POST } from "@/app/api/categories/route";

describe("Categories API route (/api/categories)", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    findManyMock.mockReset();
    createMock.mockReset();
  });

  it("lists user-scoped categories on GET", async () => {
    findManyMock.mockResolvedValueOnce([{ id: "cat_1", name: "Groceries", slug: "groceries" }]);
    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.categories).toHaveLength(1);
    expect(findManyMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: "user_1" } })
    );
  });

  it("creates a category on same-origin POST and rejects cross-origin requests", async () => {
    const csrfRes = await POST(
      new NextRequest("http://localhost:3000/api/categories", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://evil.example",
          host: "localhost:3000",
        },
        body: JSON.stringify({ name: "Coffee" }),
      })
    );
    expect(csrfRes.status).toBe(403);
    expect(await csrfRes.json()).toMatchObject({ code: "CSRF_REJECTED" });

    createMock.mockResolvedValueOnce({
      id: "cat_2",
      name: "Coffee & Tea",
      slug: "coffee-tea",
      type: "EXPENSE",
    });

    const okRes = await POST(
      new NextRequest("http://localhost:3000/api/categories", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "http://localhost:3000",
          host: "localhost:3000",
        },
        body: JSON.stringify({ name: "Coffee & Tea", type: "EXPENSE" }),
      })
    );
    expect(okRes.status).toBe(201);
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: "user_1", slug: "coffee-tea" }),
      })
    );
  });
});
