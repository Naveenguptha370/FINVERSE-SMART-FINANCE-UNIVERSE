// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, recurringFindManyMock, recurringCreateMock, accountFindFirstMock } =
  vi.hoisted(() => ({
    requireUserMock: vi.fn(),
    recurringFindManyMock: vi.fn(),
    recurringCreateMock: vi.fn(),
    accountFindFirstMock: vi.fn(),
  }));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    recurringTransaction: {
      findMany: recurringFindManyMock,
      create: recurringCreateMock,
    },
    account: {
      findFirst: accountFindFirstMock,
    },
  },
}));

import { GET, POST } from "@/app/api/recurring/route";

describe("Recurring Transactions API route (/api/recurring)", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    recurringFindManyMock.mockReset();
    recurringCreateMock.mockReset();
    accountFindFirstMock.mockReset();
  });

  it("lists recurring items with numeric amounts on GET", async () => {
    recurringFindManyMock.mockResolvedValueOnce([
      { id: "rec_1", description: "Internet", amount: "65.00" },
    ]);

    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.recurring[0].amount).toBe(65);
  });

  it("enforces account ownership and creates recurring rule on POST", async () => {
    accountFindFirstMock.mockResolvedValueOnce(null);
    const missingRes = await POST(
      new NextRequest("http://localhost:3000/api/recurring", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          accountId: "acc_bad",
          amount: 50,
          description: "Gym",
          frequency: "MONTHLY",
          startDate: "2026-04-01",
          nextDueDate: "2026-05-01",
        }),
      })
    );
    expect(missingRes.status).toBe(404);

    accountFindFirstMock.mockResolvedValueOnce({ id: "acc_1", userId: "user_1" });
    recurringCreateMock.mockResolvedValueOnce({
      id: "rec_2",
      description: "Gym",
      amount: "50",
    });
    const okRes = await POST(
      new NextRequest("http://localhost:3000/api/recurring", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          accountId: "acc_1",
          amount: 50,
          description: "Gym",
          frequency: "MONTHLY",
          startDate: "2026-04-01",
          nextDueDate: "2026-05-01",
        }),
      })
    );
    expect(okRes.status).toBe(201);
    expect((await okRes.json()).recurring.amount).toBe(50);
  });
});
