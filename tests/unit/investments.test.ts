import { describe, expect, it } from "vitest";
import { evaluateHolding, summarizePortfolio } from "@/lib/portfolio-math";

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
});
