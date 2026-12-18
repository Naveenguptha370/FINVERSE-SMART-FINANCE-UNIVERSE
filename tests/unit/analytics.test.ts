import { describe, expect, it } from "vitest";
import { aggregateMonthlyCashFlow, type AnalyticsTxInput } from "@/lib/analytics-math";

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
});
