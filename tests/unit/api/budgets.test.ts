// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireUserMock,
  budgetFindUniqueMock,
  txFindManyMock,
  budgetFindManyMock,
  categoryFindManyMock,
  transactionMock,
} = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  budgetFindUniqueMock: vi.fn(),
  txFindManyMock: vi.fn(),
  budgetFindManyMock: vi.fn(),
  categoryFindManyMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    budget: {
      findUnique: budgetFindUniqueMock,
      findMany: budgetFindManyMock,
    },
    transaction: { findMany: txFindManyMock },
    category: { findMany: categoryFindManyMock },
    $transaction: transactionMock,
  },
}));

import { GET, POST } from "@/app/api/budgets/route";

describe("Budgets API route (/api/budgets)", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1", baseCurrency: "USD" });
    budgetFindUniqueMock.mockReset();
    txFindManyMock.mockReset();
    budgetFindManyMock.mockReset();
    categoryFindManyMock.mockReset();
    transactionMock.mockReset();
  });

  it("computes monthly budget utilization and category alert flags on GET", async () => {
    budgetFindUniqueMock.mockResolvedValueOnce({
      id: "b1",
      name: "April Plan",
      totalLimit: "1000",
      categories: [
        {
          id: "bc1",
          categoryId: "cat_food",
          limitAmount: "200",
          alertThreshold: 80,
          category: { name: "Food", color: "#f59e0b" },
        },
      ],
    });
    txFindManyMock.mockResolvedValueOnce([
      { categoryId: "cat_food", baseAmount: "180" },
      { categoryId: null, baseAmount: "70" },
    ]);
    budgetFindManyMock.mockResolvedValueOnce([]);
    categoryFindManyMock.mockResolvedValueOnce([]);

    const res = await GET(new NextRequest("http://localhost:3000/api/budgets?month=4&year=2026"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.totalSpent).toBe(250);
    expect(body.budget.utilization).toBe(25);
    expect(body.budget.categories[0].spent).toBe(180);
    expect(body.budget.categories[0].isAlert).toBe(true);
    expect(body.budget.categories[0].isOver).toBe(false);
  });

  it("upserts monthly budget and category allocations on POST", async () => {
    const budgetUpsert = vi.fn().mockResolvedValue({ id: "b1", totalLimit: "3000" });
    const bcDeleteMany = vi.fn().mockResolvedValue({});
    const bcCreateMany = vi.fn().mockResolvedValue({});

    transactionMock.mockImplementationOnce(async (fn) =>
      fn({
        budget: { upsert: budgetUpsert },
        budgetCategory: { deleteMany: bcDeleteMany, createMany: bcCreateMany },
      })
    );

    const res = await POST(
      new NextRequest("http://localhost:3000/api/budgets", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "May Plan",
          month: 5,
          year: 2026,
          totalLimit: 3000,
          categories: [{ categoryId: "cat_food", limitAmount: 400, alertThreshold: 80 }],
        }),
      })
    );

    expect(res.status).toBe(201);
    expect(budgetUpsert).toHaveBeenCalledTimes(1);
    expect(bcDeleteMany).toHaveBeenCalledWith({ where: { budgetId: "b1" } });
    expect(bcCreateMany).toHaveBeenCalledTimes(1);
  });
});
