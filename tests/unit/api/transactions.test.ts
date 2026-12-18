// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, countMock, findManyMock, accountFindFirstMock, transactionMock } =
  vi.hoisted(() => ({
    requireUserMock: vi.fn(),
    countMock: vi.fn(),
    findManyMock: vi.fn(),
    accountFindFirstMock: vi.fn(),
    transactionMock: vi.fn(),
  }));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    transaction: { count: countMock, findMany: findManyMock },
    account: { findFirst: accountFindFirstMock },
    $transaction: transactionMock,
  },
}));

import { GET, POST } from "@/app/api/transactions/route";

describe("Transactions API route (/api/transactions)", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    countMock.mockReset();
    findManyMock.mockReset();
    accountFindFirstMock.mockReset();
    transactionMock.mockReset();
  });

  it("filters and paginates transactions on GET", async () => {
    countMock.mockResolvedValueOnce(1);
    findManyMock.mockResolvedValueOnce([
      {
        id: "tx_1",
        type: "EXPENSE",
        amount: "45.50",
        exchangeRate: "1",
        baseAmount: "45.50",
      },
    ]);

    const res = await GET(
      new NextRequest(
        "http://localhost:3000/api/transactions?type=EXPENSE&search=coffee&page=1&pageSize=10"
      )
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.transactions[0].amount).toBe(45.5);
    expect(body.pagination).toEqual({ page: 1, pageSize: 10, total: 1, totalPages: 1 });
  });

  it("rejects unauthorized source accounts and updates balance atomically on POST", async () => {
    accountFindFirstMock.mockResolvedValueOnce(null);
    const missingRes = await POST(
      new NextRequest("http://localhost:3000/api/transactions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          accountId: "acc_bad",
          type: "EXPENSE",
          amount: 25,
          description: "Lunch",
          date: "2026-04-01",
        }),
      })
    );
    expect(missingRes.status).toBe(404);

    accountFindFirstMock.mockResolvedValueOnce({ id: "acc_1", balance: "100.00" });
    const txCreate = vi.fn().mockResolvedValue({
      id: "tx_2",
      amount: "25.50",
      baseAmount: "25.50",
    });
    const accUpdate = vi.fn().mockResolvedValue({});
    transactionMock.mockImplementationOnce(async (fn) =>
      fn({
        transaction: { create: txCreate },
        account: { update: accUpdate },
      })
    );

    const okRes = await POST(
      new NextRequest("http://localhost:3000/api/transactions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          accountId: "acc_1",
          type: "EXPENSE",
          amount: 25.5,
          description: "Lunch",
          date: "2026-04-01",
        }),
      })
    );
    expect(okRes.status).toBe(201);
    expect(accUpdate).toHaveBeenCalledWith({
      where: { id: "acc_1" },
      data: { balance: 74.5 },
    });
  });
});
