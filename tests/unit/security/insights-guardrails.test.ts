import { describe, expect, it } from "vitest";
import { answerFinancialQuestion, type FinancialSnapshot } from "@/lib/insights";

const snapshot: FinancialSnapshot = {
  currency: "USD",
  totalBalance: 15000,
  monthlyIncome: 5000,
  monthlyExpenses: 3200,
  totalDebt: 4000,
  totalInvestments: 8000,
  topCategories: [],
  budgetUtilization: 72,
  goalsProgress: 50,
  activeGoalsCount: 1,
};

describe("AI Insights safety guardrails", () => {
  it("blocks all transaction execution keywords while allowing payoff questions", () => {
    for (const verb of ["transfer $100", "buy AAPL", "sell VTI", "execute trade", "pay rent"]) {
      const reply = answerFinancialQuestion(verb, snapshot);
      expect(reply.toLowerCase()).toContain("never executes financial transactions");
    }

    const payoffReply = answerFinancialQuestion("What is my debt payoff status?", snapshot);
    expect(payoffReply).toContain("$4,000.00");
  });

  it("handles empty categories, budget, goals, and fallback snapshot summary", () => {
    expect(answerFinancialQuestion("Where do I spend most?", snapshot)).toContain(
      "no categorized expenses"
    );
    expect(answerFinancialQuestion("How is my budget?", snapshot)).toContain("72.0%");
    expect(answerFinancialQuestion("How are my goals?", snapshot)).toContain("50.0%");
    expect(answerFinancialQuestion("Hello there", snapshot)).toContain("Net Worth $19,000.00");
  });
});
