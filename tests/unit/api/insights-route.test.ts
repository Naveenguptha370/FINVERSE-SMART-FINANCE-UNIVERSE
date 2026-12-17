// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireUserMock,
  accountFindManyMock,
  txFindManyMock,
  debtFindManyMock,
  invFindManyMock,
  budgetFindUniqueMock,
  goalFindManyMock,
} = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  accountFindManyMock: vi.fn(),
  txFindManyMock: vi.fn(),
  debtFindManyMock: vi.fn(),
  invFindManyMock: vi.fn(),
  budgetFindUniqueMock: vi.fn(),
  goalFindManyMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    account: { findMany: accountFindManyMock },
    transaction: { findMany: txFindManyMock },
    debt: { findMany: debtFindManyMock },
    investment: { findMany: invFindManyMock },
    budget: { findUnique: budgetFindUniqueMock },
    financialGoal: { findMany: goalFindManyMock },
  },
}));

import { GET, POST } from "@/app/api/insights/route";

describe("AI Insights API route (/api/insights)", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1", baseCurrency: "USD" });
    accountFindManyMock.mockReset().mockResolvedValue([{ balance: "10000", includeInTotal: true }]);
    txFindManyMock.mockReset().mockResolvedValue([
      { type: "INCOME", baseAmount: "5000", category: null },
      { type: "EXPENSE", baseAmount: "2000", category: { name: "Housing" } },
    ]);
    debtFindManyMock.mockReset().mockResolvedValue([{ currentBalance: "1000" }]);
    invFindManyMock.mockReset().mockResolvedValue([{ quantity: "10", currentPrice: "200" }]);
    budgetFindUniqueMock.mockReset().mockResolvedValue({ totalLimit: "4000" });
    goalFindManyMock
      .mockReset()
      .mockResolvedValue([{ currentAmount: "500", targetAmount: "1000" }]);
  });

  it("returns grounded snapshot, insights, and disclaimer on GET", async () => {
    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.aiGenerated).toBe(true);
    expect(body.disclaimer).toContain("Informational only");
    expect(body.snapshot.totalBalance).toBe(10000);
    expect(body.snapshot.totalInvestments).toBe(2000);
    expect(Array.isArray(body.insights)).toBe(true);
  });

  it("validates question length and enforces read-only guardrail on POST", async () => {
    const badRes = await POST(
      new NextRequest("http://localhost:3000/api/insights", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: "?" }),
      })
    );
    expect(badRes.status).toBe(400);

    const txRes = await POST(
      new NextRequest("http://localhost:3000/api/insights", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: "Please transfer $500 to savings" }),
      })
    );
    const txBody = await txRes.json();
    expect(txRes.status).toBe(200);
    expect(txBody.aiGenerated).toBe(true);
    expect(txBody.answer.toLowerCase()).toContain("never executes financial transactions");
  });
});
