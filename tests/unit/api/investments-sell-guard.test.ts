// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, invFindFirstMock, transactionMock } = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  invFindFirstMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    investment: { findFirst: invFindFirstMock },
    $transaction: transactionMock,
  },
}));

import { POST } from "@/app/api/investments/[id]/transactions/route";

describe("POST /api/investments/[id]/transactions oversell guard", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    invFindFirstMock.mockReset();
    transactionMock.mockReset();
  });

  it("rejects SELL when quantity exceeds held shares with 400 INSUFFICIENT_HOLDINGS", async () => {
    invFindFirstMock.mockResolvedValueOnce({
      id: "inv_1",
      userId: "user_1",
      quantity: "5",
      averageCost: "100",
    });

    const res = await POST(
      new NextRequest("http://localhost:3000/api/investments/inv_1/transactions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type: "SELL",
          quantity: 10,
          price: 120,
          fees: 0,
          date: "2026-04-15",
        }),
      }),
      { params: Promise.resolve({ id: "inv_1" }) }
    );

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ code: "INSUFFICIENT_HOLDINGS" });
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it("allows SELL within held quantity and updates remaining shares", async () => {
    invFindFirstMock.mockResolvedValueOnce({
      id: "inv_1",
      userId: "user_1",
      quantity: "5",
      averageCost: "100",
    });

    const txCreate = vi.fn().mockResolvedValue({ id: "itx_2", totalAmount: "360" });
    const invUpdate = vi.fn().mockResolvedValue({});
    transactionMock.mockImplementationOnce(async (fn) =>
      fn({ investmentTransaction: { create: txCreate }, investment: { update: invUpdate } })
    );

    const res = await POST(
      new NextRequest("http://localhost:3000/api/investments/inv_1/transactions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type: "SELL",
          quantity: 3,
          price: 120,
          fees: 0,
          date: "2026-04-15",
        }),
      }),
      { params: Promise.resolve({ id: "inv_1" }) }
    );

    expect(res.status).toBe(201);
    expect(invUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ quantity: 2 }) })
    );
  });
});
