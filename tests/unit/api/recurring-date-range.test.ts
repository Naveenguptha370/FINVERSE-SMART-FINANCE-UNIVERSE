// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, accountFindFirstMock, recurringCreateMock } = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  accountFindFirstMock: vi.fn(),
  recurringCreateMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    account: { findFirst: accountFindFirstMock },
    recurringTransaction: { create: recurringCreateMock },
  },
}));

import { POST } from "@/app/api/recurring/route";

describe("POST /api/recurring date-range validation", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    accountFindFirstMock.mockReset();
    recurringCreateMock.mockReset();
  });

  it("rejects nextDueDate or endDate earlier than startDate with 400 INVALID_DATE_RANGE", async () => {
    const dueRes = await POST(
      new NextRequest("http://localhost:3000/api/recurring", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          accountId: "acc_1",
          amount: 50,
          description: "Gym",
          frequency: "MONTHLY",
          startDate: "2026-05-01",
          nextDueDate: "2026-04-01",
        }),
      })
    );
    expect(dueRes.status).toBe(400);
    expect(await dueRes.json()).toMatchObject({ code: "INVALID_DATE_RANGE" });

    const endRes = await POST(
      new NextRequest("http://localhost:3000/api/recurring", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          accountId: "acc_1",
          amount: 50,
          description: "Gym",
          frequency: "MONTHLY",
          startDate: "2026-05-01",
          nextDueDate: "2026-06-01",
          endDate: "2026-04-15",
        }),
      })
    );
    expect(endRes.status).toBe(400);
    expect(await endRes.json()).toMatchObject({ code: "INVALID_DATE_RANGE" });
    expect(recurringCreateMock).not.toHaveBeenCalled();
  });
});
