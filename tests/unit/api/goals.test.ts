// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireUserMock,
  goalFindManyMock,
  goalCreateMock,
  goalFindFirstMock,
  accountFindFirstMock,
  transactionMock,
} = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  goalFindManyMock: vi.fn(),
  goalCreateMock: vi.fn(),
  goalFindFirstMock: vi.fn(),
  accountFindFirstMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    financialGoal: {
      findMany: goalFindManyMock,
      create: goalCreateMock,
      findFirst: goalFindFirstMock,
    },
    account: { findFirst: accountFindFirstMock },
    $transaction: transactionMock,
  },
}));

import { GET, POST as createGoal } from "@/app/api/goals/route";
import { POST as contributeGoal } from "@/app/api/goals/[id]/contributions/route";

describe("Goals & Contributions API routes", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1", baseCurrency: "USD" });
    goalFindManyMock.mockReset();
    goalCreateMock.mockReset();
    goalFindFirstMock.mockReset();
    accountFindFirstMock.mockReset();
    transactionMock.mockReset();
  });

  it("lists goals with progress and creates a completed goal when already funded", async () => {
    goalFindManyMock.mockResolvedValueOnce([
      {
        id: "g1",
        targetAmount: "1000",
        currentAmount: "250",
        targetDate: null,
        contributions: [],
      },
    ]);

    const getRes = await GET();
    const getBody = await getRes.json();
    expect(getRes.status).toBe(200);
    expect(getBody.goals[0].progress).toBe(25);
    expect(getBody.goals[0].remaining).toBe(750);

    goalCreateMock.mockResolvedValueOnce({
      id: "g2",
      targetAmount: "500",
      currentAmount: "500",
      status: "COMPLETED",
    });
    const postRes = await createGoal(
      new NextRequest("http://localhost:3000/api/goals", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Trip", targetAmount: 500, currentAmount: 500 }),
      })
    );
    expect(postRes.status).toBe(201);
    expect(goalCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ status: "COMPLETED" }) })
    );
  });

  it("adds atomic contribution, deducts source account, and emits milestone notifications", async () => {
    goalFindFirstMock.mockResolvedValueOnce({
      id: "g1",
      name: "Emergency",
      userId: "user_1",
      status: "ACTIVE",
      currentAmount: "200",
      targetAmount: "1000",
    });
    accountFindFirstMock.mockResolvedValueOnce({ id: "acc_1", userId: "user_1" });

    const contribCreate = vi.fn().mockResolvedValue({ id: "c1", amount: "300" });
    const goalUpdate = vi
      .fn()
      .mockResolvedValue({ id: "g1", currentAmount: "500", targetAmount: "1000" });
    const accFindUniqueOrThrow = vi.fn().mockResolvedValue({ id: "acc_1", balance: "1000" });
    const accUpdate = vi.fn().mockResolvedValue({});
    const notifCreate = vi.fn().mockResolvedValue({});

    transactionMock.mockImplementationOnce(async (fn) =>
      fn({
        goalContribution: { create: contribCreate },
        financialGoal: { update: goalUpdate },
        account: { findUniqueOrThrow: accFindUniqueOrThrow, update: accUpdate },
        notification: { create: notifCreate },
      })
    );

    const res = await contributeGoal(
      new NextRequest("http://localhost:3000/api/goals/g1/contributions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amount: 300, accountId: "acc_1" }),
      }),
      { params: Promise.resolve({ id: "g1" }) }
    );

    expect(res.status).toBe(200);
    expect(accUpdate).toHaveBeenCalledWith({
      where: { id: "acc_1" },
      data: { balance: 700 },
    });
    // Crosses 25% and 50% milestones (from 20% to 50%)
    expect(notifCreate).toHaveBeenCalledTimes(2);
  });
});
