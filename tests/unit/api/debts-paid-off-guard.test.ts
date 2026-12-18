// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, debtFindFirstMock, transactionMock } = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  debtFindFirstMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    debt: { findFirst: debtFindFirstMock },
    $transaction: transactionMock,
  },
}));

import { POST } from "@/app/api/debts/[id]/payments/route";

describe("POST /api/debts/[id]/payments paid-off guard", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    debtFindFirstMock.mockReset();
    transactionMock.mockReset();
  });

  it("rejects payments against an already paid-off debt with 400 DEBT_ALREADY_PAID", async () => {
    debtFindFirstMock.mockResolvedValueOnce({
      id: "d_paid",
      userId: "user_1",
      currentBalance: "0",
      interestRate: "6",
      isPaidOff: true,
    });

    const res = await POST(
      new NextRequest("http://localhost:3000/api/debts/d_paid/payments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ amount: 100 }),
      }),
      { params: Promise.resolve({ id: "d_paid" }) }
    );

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: "DEBT_ALREADY_PAID" });
    expect(transactionMock).not.toHaveBeenCalled();
  });
});
