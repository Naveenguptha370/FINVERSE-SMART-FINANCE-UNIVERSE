// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock } = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}));

import { GET } from "@/app/api/budgets/route";

describe("GET /api/budgets query parameter validation", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1", baseCurrency: "USD" });
  });

  it("rejects out-of-range month or year query params with 400 VALIDATION_ERROR", async () => {
    const badMonthRes = await GET(new NextRequest("http://localhost:3000/api/budgets?month=13"));
    expect(badMonthRes.status).toBe(400);
    expect(await badMonthRes.json()).toMatchObject({ code: "VALIDATION_ERROR" });

    const badYearRes = await GET(
      new NextRequest("http://localhost:3000/api/budgets?month=4&year=1999")
    );
    expect(badYearRes.status).toBe(400);
    expect(await badYearRes.json()).toMatchObject({ code: "VALIDATION_ERROR" });
  });
});
