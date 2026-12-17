// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, goalFindFirstMock, transactionMock } = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  goalFindFirstMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    financialGoal: { findFirst: goalFindFirstMock },
    $transaction: transactionMock,
  },
}));

import { POST } from "@/app/api/goals/[id]/contributions/route";

describe("POST /api/goals/[id]/contributions cancelled goal guard", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    goalFindFirstMock.mockReset();
    transactionMock.mockReset();
  });

  it("rejects contributions to a CANCELLED goal with 400 GOAL_CANCELLED", async () => {
    goalFindFirstMock.mockResolvedValueOnce({
      id: "g_cancelled",
      userId: "user_1",
      status: "CANCELLED",
      currentAmount: "100",
      targetAmount: "1000",
    });

    const res = await POST(
      new NextRequest("http://localhost:3000/api/goals/g_cancelled/contributions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amount: 50 }),
      }),
      { params: Promise.resolve({ id: "g_cancelled" }) }
    );

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: "GOAL_CANCELLED" });
    expect(transactionMock).not.toHaveBeenCalled();
  });
});
