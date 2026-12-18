import { describe, expect, it } from "vitest";
import {
  aggregateCategorySpending,
  aggregateMonthlyCashFlow,
  buildNetWorthSeries,
  getTopMerchants,
  type AnalyticsTxInput,
} from "@/lib/analytics-math";

const sampleTxs: AnalyticsTxInput[] = [
  { type: "INCOME", baseAmount: 5000, date: new Date(2026, 0, 5), categoryName: "Salary" },
  { type: "EXPENSE", baseAmount: 1500, date: new Date(2026, 0, 10), categoryName: "Housing", merchant: "Landlord" },
  { type: "EXPENSE", baseAmount: 500, date: new Date(2026, 0, 12), categoryName: "Groceries", merchant: "FreshMart" },
  { type: "TRANSFER", baseAmount: 1000, date: new Date(2026, 0, 15) },
  { type: "INCOME", baseAmount: 5000, date: new Date(2026, 1, 5), categoryName: "Salary" },
  { type: "EXPENSE", baseAmount: 2000, date: new Date(2026, 1, 18), categoryName: "Travel", merchant: "SkyAir" },
];

describe("FINVERSE analytics aggregations", () => {
  it("aggregates monthly cash flow while excluding internal transfers", () => {
    const flows = aggregateMonthlyCashFlow(sampleTxs);
    expect(flows).toEqual([
      { period: "2026-01", income: 5000, expenses: 2000, netCashFlow: 3000, savingsRate: 60 },
      { period: "2026-02", income: 5000, expenses: 2000, netCashFlow: 3000, savingsRate: 60 },
    ]);
  });

  it("returns empty array for empty transaction history", () => {
    expect(aggregateMonthlyCashFlow([])).toEqual([]);
  });

  it("ranks category spending, top merchants, and reconstructs net worth history", () => {
    const categories = aggregateCategorySpending(sampleTxs);
    expect(categories[0]).toEqual({ name: "Travel", amount: 2000, sharePct: 50 });
    expect(categories[1]).toEqual({ name: "Housing", amount: 1500, sharePct: 37.5 });

    const merchants = getTopMerchants(sampleTxs, 2);
    expect(merchants).toEqual([
      { merchant: "SkyAir", total: 2000, count: 1 },
      { merchant: "Landlord", total: 1500, count: 1 },
    ]);

    const flows = aggregateMonthlyCashFlow(sampleTxs);
    const nw = buildNetWorthSeries({
      currentLiquid: 10000,
      currentInvestments: 5000,
      currentDebt: 2000,
      monthlyFlows: flows,
    });
    expect(nw).toEqual([
      { period: "2026-01", netWorth: 10000 },
      { period: "2026-02", netWorth: 13000 },
    ]);
  });
});
