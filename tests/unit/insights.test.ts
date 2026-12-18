import { describe, expect, it } from "vitest";
import { answerFinancialQuestion, generateFinancialInsights } from "@/lib/insights";

const sampleSnapshot = {
  currency: "USD",
  totalBalance: 25000,
  monthlyIncome: 6000,
  monthlyExpenses: 4000,
  totalDebt: 10000,
  totalInvestments: 15000,
  topCategories: [{ name: "Housing", amount: 2000 }],
  budgetUtilization: 85,
  goalsProgress: 60,
  activeGoalsCount: 2,
};

describe("FINVERSE grounded AI insights", () => {
  it("generates grounded insights based on authorized snapshot", () => {
    const insights = generateFinancialInsights(sampleSnapshot);
    expect(insights.length).toBeGreaterThanOrEqual(4);
    expect(insights.some((i) => i.title.includes("Strong Savings Rate"))).toBe(true);
    expect(insights.some((i) => i.title.includes("Housing"))).toBe(true);
  });

  it("answers net worth question accurately without fabricating values", () => {
    const ans = answerFinancialQuestion("What is my net worth?", sampleSnapshot);
    expect(ans).toContain("$30,000.00");
  });

  it("refuses to execute financial transactions", () => {
    const ans = answerFinancialQuestion("Can you transfer $500 to savings?", sampleSnapshot);
    expect(ans.toLowerCase()).toContain("never executes financial transactions");
  });

  it("never guarantees investment returns", () => {
    const ans = answerFinancialQuestion("What return will my stocks make?", sampleSnapshot);
    expect(ans.toLowerCase()).toContain("cannot guarantee");
  });

  it("blocks buy, sell, execute, and pay commands while allowing payoff questions", () => {
    expect(answerFinancialQuestion("Buy 10 shares of VOO", sampleSnapshot).toLowerCase()).toContain(
      "never executes financial transactions"
    );
    expect(answerFinancialQuestion("Sell my ETF now", sampleSnapshot).toLowerCase()).toContain(
      "never executes financial transactions"
    );
    expect(answerFinancialQuestion("Pay my credit card bill", sampleSnapshot).toLowerCase()).toContain(
      "never executes financial transactions"
    );
    expect(answerFinancialQuestion("What is my debt payoff plan?", sampleSnapshot).toLowerCase()).toContain(
      "avalanche"
    );
  });

  it("handles negative cash flow, empty income, and runway questions accurately", () => {
    const deficit = generateFinancialInsights({
      ...sampleSnapshot,
      monthlyIncome: 2000,
      monthlyExpenses: 3200,
      budgetUtilization: 105,
    });
    expect(deficit.some((i) => i.id === "cash-flow-deficit")).toBe(true);
    expect(deficit.some((i) => i.id === "emergency-runway")).toBe(true);

    const noIncome = generateFinancialInsights({
      ...sampleSnapshot,
      monthlyIncome: 0,
      monthlyExpenses: 0,
      topCategories: [],
      budgetUtilization: 0,
      totalDebt: 0,
      totalInvestments: 0,
      activeGoalsCount: 0,
    });
    expect(noIncome[0]?.id).toBe("no-income-recorded");

    const runwayAns = answerFinancialQuestion("How many months is my emergency runway?", sampleSnapshot);
    expect(runwayAns).toContain("6.3 months");
  });
});
