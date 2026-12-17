// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { queryRawMock } = vi.hoisted(() => ({
  queryRawMock: vi.fn(),
}));

vi.mock("@/lib/prisma", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/prisma")>();
  return {
    ...actual,
    prisma: {
      $queryRaw: queryRawMock,
    },
  };
});

import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  beforeEach(() => {
    queryRawMock.mockReset();
  });

  it("returns 200 status ok when database query succeeds", async () => {
    queryRawMock.mockResolvedValueOnce([{ "1": 1 }]);
    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(typeof body.timestamp).toBe("string");
  });

  it("returns 503 status error when database query fails", async () => {
    queryRawMock.mockRejectedValueOnce(new Error("Environment variable not found: DATABASE_URL"));
    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(503);
    expect(body.status).toBe("error");
    expect(body.message).toContain("DATABASE_URL");
  });
});
