// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requireUserMock,
  invFindManyMock,
  invCreateMock,
  invFindFirstMock,
  transactionMock,
  isLiveMarketMock,
} = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  invFindManyMock: vi.fn(),
  invCreateMock: vi.fn(),
  invFindFirstMock: vi.fn(),
  transactionMock: vi.fn(),
  isLiveMarketMock: vi.fn().mockReturnValue(false),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/env", () => ({
  isLiveMarketDataConfigured: isLiveMarketMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    investment: {
      findMany: invFindManyMock,
      create: invCreateMock,
      findFirst: invFindFirstMock,
    },
    $transaction: transactionMock,
  },
}));

import { GET, POST as createInvestment } from "@/app/api/investments/route";
import { POST as recordInvestmentTx } from "@/app/api/investments/[id]/transactions/route";

describe("Investments & Investment Transactions API routes", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1", baseCurrency: "USD" });
    invFindManyMock.mockReset();
    invCreateMock.mockReset();
    invFindFirstMock.mockReset();
    transactionMock.mockReset();
  });

  it("computes portfolio valuation, gain/loss, and allocation on GET", async () => {
    invFindManyMock.mockResolvedValueOnce([
      {
        id: "inv_1",
        symbol: "VTI",
        assetType: "ETF",
        quantity: "10",
        averageCost: "200",
        currentPrice: "250",
        transactions: [],
      },
    ]);

    const res = await GET();
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.liveMarketDataConfigured).toBe(false);
    expect(body.summary.totalValue).toBe(2500);
    expect(body.summary.totalCost).toBe(2000);
    expect(body.summary.totalGain).toBe(500);
    expect(body.allocation[0]).toEqual({ assetType: "ETF", value: 2500, percentage: 100 });
  });

  it("creates holding with simulated flag and recalculates weighted average cost on BUY", async () => {
    invCreateMock.mockResolvedValueOnce({
      id: "inv_2",
      symbol: "AAPL",
      quantity: "5",
      averageCost: "180",
      currentPrice: "180",
    });

    const createRes = await createInvestment(
      new NextRequest("http://localhost:3000/api/investments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          symbol: "aapl",
          name: "Apple Inc.",
          assetType: "STOCK",
          quantity: 5,
          averageCost: 180,
          currentPrice: 180,
        }),
      })
    );
    expect(createRes.status).toBe(201);
    expect(invCreateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ symbol: "AAPL", isSimulatedData: true }),
      })
    );

    invFindFirstMock.mockResolvedValueOnce({
      id: "inv_1",
      userId: "user_1",
      quantity: "10",
      averageCost: "100",
    });
    const txCreate = vi.fn().mockResolvedValue({ id: "itx_1", totalAmount: "2000" });
    const invUpdate = vi.fn().mockResolvedValue({});
    transactionMock.mockImplementationOnce(async (fn) =>
      fn({ investmentTransaction: { create: txCreate }, investment: { update: invUpdate } })
    );

    const buyRes = await recordInvestmentTx(
      new NextRequest("http://localhost:3000/api/investments/inv_1/transactions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          type: "BUY",
          quantity: 10,
          price: 200,
          fees: 0,
          date: "2026-04-15",
        }),
      }),
      { params: Promise.resolve({ id: "inv_1" }) }
    );
    expect(buyRes.status).toBe(201);
    expect(invUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ quantity: 20, averageCost: 150, currentPrice: 200 }),
      })
    );
  });
});
