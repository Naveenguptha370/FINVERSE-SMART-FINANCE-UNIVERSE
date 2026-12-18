// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, debtFindManyMock, debtCreateMock, debtFindFirstMock, transactionMock } =
  vi.hoisted(() => ({
    requireUserMock: vi.fn(),
    debtFindManyMock: vi.fn(),
    debtCreateMock: vi.fn(),
    debtFindFirstMock: vi.fn(),
    transactionMock: vi.fn(),
  }));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    debt: {
      findMany: debtFindManyMock,
      create: debtCreateMock,
      findFirst: debtFindFirstMock,
    },
    $transaction: transactionMock,
  },
}));

import { GET, POST as createDebt } from "@/app/api/debts/route";
import { POST as payDebt } from "@/app/api/debts/[id]/payments/route";

describe("Debts & Debt Payments API routes", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1", baseCurrency: "USD" });
    debtFindManyMock.mockReset();
    debtCreateMock.mockReset();
    debtFindFirstMock.mockReset();
    transactionMock.mockReset();
  });

  it("computes weighted APR, payoff summary, and creates debt records", async () => {
    debtFindManyMock.mockResolvedValueOnce([
      {
        id: "d1",
        originalBalance: "5000",
        currentBalance: "2000",
        interestRate: "12",
        minimumPayment: "200",
        isPaidOff: false,
        payments: [],
      },
      {
        id: "d2",
        originalBalance: "10000",
        currentBalance: "8000",
        interestRate: "6",
        minimumPayment: "300",
        isPaidOff: false,
        payments: [],
      },
    ]);

    const getRes = await GET();
    const getBody = await getRes.json();
    expect(getRes.status).toBe(200);
    expect(getBody.summary.totalDebt).toBe(10000);
    expect(getBody.summary.weightedApr).toBe(7.2);

    debtCreateMock.mockResolvedValueOnce({
      id: "d3",
      originalBalance: "1000",
      currentBalance: "1000",
      interestRate: "5",
      minimumPayment: "50",
    });
    const postRes = await createDebt(
      new NextRequest("http://localhost:3000/api/debts", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Personal Loan",
          type: "PERSONAL_LOAN",
          originalBalance: 1000,
          currentBalance: 1000,
          interestRate: 5,
          minimumPayment: 50,
        }),
      })
    );
    expect(postRes.status).toBe(201);
  });

  it("splits debt payment into interest and principal and marks debt paid off at 0", async () => {
    debtFindFirstMock.mockResolvedValueOnce({
      id: "d1",
      userId: "user_1",
      currentBalance: "1000",
      interestRate: "12",
    });

    const payCreate = vi.fn().mockResolvedValue({
      id: "p1",
      amount: "1010",
      principal: "1000",
      interest: "10",
    });
    const debtUpdate = vi
      .fn()
      .mockResolvedValue({ id: "d1", currentBalance: "0", isPaidOff: true });
    transactionMock.mockImplementationOnce(async (fn) =>
      fn({
        debtPayment: { create: payCreate },
        debt: { update: debtUpdate },
      })
    );

    const res = await payDebt(
      new NextRequest("http://localhost:3000/api/debts/d1/payments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amount: 1010 }),
      }),
      { params: Promise.resolve({ id: "d1" }) }
    );

    expect(res.status).toBe(200);
    expect(payCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ principal: 1000, interest: 10 }),
      })
    );
    expect(debtUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ data: { currentBalance: 0, isPaidOff: true } })
    );
  });
});
