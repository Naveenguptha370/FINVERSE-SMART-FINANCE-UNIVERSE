// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireUserMock,
  accountFindManyMock,
  txFindManyMock,
  recurringFindManyMock,
  goalFindManyMock,
  invFindManyMock,
  debtFindManyMock,
  budgetFindUniqueMock,
} = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  accountFindManyMock: vi.fn(),
  txFindManyMock: vi.fn(),
  recurringFindManyMock: vi.fn(),
  goalFindManyMock: vi.fn(),
  invFindManyMock: vi.fn(),
  debtFindManyMock: vi.fn(),
  budgetFindUniqueMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    account: { findMany: accountFindManyMock },
    transaction: { findMany: txFindManyMock },
    recurringTransaction: { findMany: recurringFindManyMock },
    financialGoal: { findMany: goalFindManyMock },
    investment: { findMany: invFindManyMock },
    debt: { findMany: debtFindManyMock },
    budget: { findUnique: budgetFindUniqueMock },
  },
}));

import { GET as getDashboard } from "@/app/api/dashboard/route";
import { GET as getAnalytics } from "@/app/api/analytics/route";

describe("Dashboard & Analytics API routes", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1", baseCurrency: "USD" });
    accountFindManyMock.mockReset();
    txFindManyMock.mockReset();
    recurringFindManyMock.mockReset();
    goalFindManyMock.mockReset();
    invFindManyMock.mockReset();
    debtFindManyMock.mockReset();
    budgetFindUniqueMock.mockReset();
  });

  it("aggregates KPIs, net worth, and 6-month series in GET /api/dashboard", async () => {
    accountFindManyMock.mockResolvedValueOnce([{ balance: "12000", includeInTotal: true }]);
    txFindManyMock
      .mockResolvedValueOnce([]) // recent
      .mockResolvedValueOnce([
        { type: "INCOME", baseAmount: "5000" },
        { type: "EXPENSE", baseAmount: "3000" },
      ])
      .mockResolvedValueOnce([]); // 6 months
    recurringFindManyMock.mockResolvedValueOnce([]);
    goalFindManyMock.mockResolvedValueOnce([]);
    invFindManyMock.mockResolvedValueOnce([
      { quantity: "10", averageCost: "100", currentPrice: "150", isSimulatedData: true },
    ]);
    debtFindManyMock.mockResolvedValueOnce([{ currentBalance: "2500" }]);
    budgetFindUniqueMock.mockResolvedValueOnce({ totalLimit: "4000" });

    const res = await getDashboard();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.summary.totalBalance).toBe(12000);
    expect(body.summary.netCashFlow).toBe(2000);
    expect(body.summary.savingsRate).toBe(40);
    expect(body.summary.portfolioValue).toBe(1500);
    expect(body.summary.netWorth).toBe(11000);
    expect(body.summary.budgetUsagePct).toBe(75);
    expect(body.cashFlowSeries).toHaveLength(6);
  });

  it("clamps months query to 3..12 and computes category breakdown in GET /api/analytics", async () => {
    const now = new Date();
    txFindManyMock.mockResolvedValueOnce([
      {
        date: now,
        type: "EXPENSE",
        baseAmount: "400",
        category: { name: "Groceries", color: "#84cc16" },
      },
      {
        date: now,
        type: "INCOME",
        baseAmount: "1000",
        category: null,
      },
    ]);
    accountFindManyMock.mockResolvedValueOnce([{ balance: "5000", includeInTotal: true }]);
    invFindManyMock.mockResolvedValueOnce([]);
    debtFindManyMock.mockResolvedValueOnce([{ currentBalance: "1000" }]);

    const res = await getAnalytics(
      new NextRequest("http://localhost:3000/api/analytics?months=24")
    );
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.months).toBe(12);
    expect(body.currentNetWorth).toBe(4000);
    expect(body.monthly).toHaveLength(12);
    expect(body.netWorthHistory).toHaveLength(12);
    expect(body.categoryBreakdown[0]).toMatchObject({
      name: "Groceries",
      amount: 400,
      percentage: 100,
    });
  });
});
