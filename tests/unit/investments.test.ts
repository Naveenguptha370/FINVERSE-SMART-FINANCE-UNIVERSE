import { afterEach, describe, expect, it } from "vitest";
import { getMarketQuoteDisclosure } from "@/lib/market-data";
import {
  applyInvestmentTrade,
  computeAssetAllocation,
  evaluateHolding,
  summarizePortfolio,
} from "@/lib/portfolio-math";

describe("FINVERSE portfolio valuation and market data", () => {
  it("evaluates individual holdings and unrealized P&L accurately", () => {
    const val = evaluateHolding({
      assetType: "ETF",
      quantity: 10,
      averageCost: 400,
      currentPrice: 500,
    });
    expect(val).toEqual({
      quantity: 10,
      averageCost: 400,
      currentPrice: 500,
      marketValue: 5000,
      costBasis: 4000,
      unrealizedGainLoss: 1000,
      unrealizedGainLossPct: 25,
    });
  });

  it("summarizes portfolio totals across multiple holdings", () => {
    const summary = summarizePortfolio([
      { assetType: "STOCK", quantity: 5, averageCost: 100, currentPrice: 120 },
      { assetType: "BOND", quantity: 10, averageCost: 50, currentPrice: 45 },
    ]);
    expect(summary).toEqual({
      totalValue: 1050,
      totalCost: 1000,
      totalGain: 50,
      totalGainPct: 5,
      holdingsCount: 2,
    });
  });

  it("computes sorted asset allocation and updates cost basis on BUY/SELL trades", () => {
    const alloc = computeAssetAllocation([
      { assetType: "STOCK", quantity: 10, averageCost: 50, currentPrice: 75 },
      { assetType: "CASH", quantity: 250, averageCost: 1, currentPrice: 1 },
    ]);
    expect(alloc).toEqual([
      { assetType: "STOCK", value: 750, percentage: 75 },
      { assetType: "CASH", value: 250, percentage: 25 },
    ]);

    const afterBuy = applyInvestmentTrade({
      currentQuantity: 10,
      currentAverageCost: 100,
      action: "BUY",
      tradeQuantity: 10,
      tradePrice: 140,
      fees: 0,
    });
    expect(afterBuy).toEqual({ nextQuantity: 20, nextAverageCost: 120, realizedGainLoss: 0 });

    const afterSell = applyInvestmentTrade({
      currentQuantity: 20,
      currentAverageCost: 120,
      action: "SELL",
      tradeQuantity: 5,
      tradePrice: 150,
      fees: 10,
    });
    expect(afterSell).toEqual({ nextQuantity: 15, nextAverageCost: 120, realizedGainLoss: 140 });
  });

  const prevKey = process.env.MARKET_DATA_API_KEY;
  afterEach(() => {
    if (prevKey === undefined) {
      delete process.env.MARKET_DATA_API_KEY;
    } else {
      process.env.MARKET_DATA_API_KEY = prevKey;
    }
  });

  it("clearly labels simulated vs live market quotes", () => {
    delete process.env.MARKET_DATA_API_KEY;
    const sim = getMarketQuoteDisclosure("voo");
    expect(sim.source).toBe("SIMULATED");
    expect(sim.symbol).toBe("VOO");
    expect(sim.disclaimer.toLowerCase()).toContain("simulated");

    process.env.MARKET_DATA_API_KEY = "demo-live-key";
    const live = getMarketQuoteDisclosure("voo", 525);
    expect(live.source).toBe("LIVE");
    expect(live.price).toBe(525);
  });
});
