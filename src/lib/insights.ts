import { calculatePercentage, calculateSavingsRate, formatCurrency } from "@/lib/money";

export interface FinancialSnapshot {
  currency: string;
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  totalDebt: number;
  totalInvestments: number;
  topCategories: { name: string; amount: number }[];
  budgetUtilization: number;
  goalsProgress: number;
  activeGoalsCount: number;
}

export interface GeneratedInsight {
  id: string;
  title: string;
  category: "cash_flow" | "spending" | "budget" | "debt" | "savings" | "portfolio";
  severity: "positive" | "info" | "warning";
  summary: string;
  recommendation: string;
}

/**
 * Generates deterministic, strictly grounded financial insights from authorized user data.
 * Never fabricates data, never guarantees investment returns, and never executes transactions.
 */
export function generateFinancialInsights(snapshot: FinancialSnapshot): GeneratedInsight[] {
  const insights: GeneratedInsight[] = [];
  const savingsRate = calculateSavingsRate(snapshot.monthlyIncome, snapshot.monthlyExpenses);
  const netCashFlow = snapshot.monthlyIncome - snapshot.monthlyExpenses;
  const fmt = (val: number) => formatCurrency(val, snapshot.currency);

  if (snapshot.monthlyIncome > 0) {
    if (savingsRate >= 20) {
      insights.push({
        id: "savings-rate-strong",
        title: `Strong Savings Rate (${savingsRate.toFixed(1)}%)`,
        category: "cash_flow",
        severity: "positive",
        summary: `This month your recorded income is ${fmt(snapshot.monthlyIncome)} and expenses are ${fmt(snapshot.monthlyExpenses)}, leaving a net cash flow of ${fmt(netCashFlow)}.`,
        recommendation:
          "You are exceeding the 20% savings benchmark. Consider directing surplus cash toward high-priority savings goals or paying down highest-APR debt.",
      });
    } else if (savingsRate >= 0) {
      insights.push({
        id: "savings-rate-moderate",
        title: `Moderate Savings Rate (${savingsRate.toFixed(1)}%)`,
        category: "cash_flow",
        severity: "info",
        summary: `Your net cash flow this month is ${fmt(netCashFlow)} based on ${fmt(snapshot.monthlyIncome)} in income and ${fmt(snapshot.monthlyExpenses)} in expenses.`,
        recommendation:
          "Review discretionary categories to see whether trimming 5–10% could push your savings rate closer to 20%.",
      });
    } else {
      insights.push({
        id: "cash-flow-deficit",
        title: "Negative Monthly Cash Flow Detected",
        category: "cash_flow",
        severity: "warning",
        summary: `Recorded expenses (${fmt(snapshot.monthlyExpenses)}) exceed recorded income (${fmt(snapshot.monthlyIncome)}) by ${fmt(Math.abs(netCashFlow))}.`,
        recommendation:
          "Pause non-essential discretionary spending temporarily and review recurring subscriptions in your Transactions module.",
      });
    }
  } else {
    insights.push({
      id: "no-income-recorded",
      title: "Add Income Transactions for Deeper Analysis",
      category: "cash_flow",
      severity: "info",
      summary: "No income transactions have been recorded for the current month yet.",
      recommendation:
        "Log your primary income sources to unlock accurate savings rate and cash-flow projections.",
    });
  }

  if (snapshot.topCategories.length > 0 && snapshot.monthlyExpenses > 0) {
    const top = snapshot.topCategories[0];
    const share = calculatePercentage(top.amount, snapshot.monthlyExpenses);
    insights.push({
      id: "top-spending-category",
      title: `Top Expense: ${top.name} (${share.toFixed(1)}%)`,
      category: "spending",
      severity: share > 40 ? "warning" : "info",
      summary: `${top.name} accounts for ${fmt(top.amount)} (${share.toFixed(1)}%) of your recorded monthly spending.`,
      recommendation:
        share > 40
          ? `Because ${top.name} represents a large share of your spending, consider setting a dedicated monthly budget limit for it.`
          : `Monitor ${top.name} against your monthly budget to maintain consistent spending habits.`,
    });
  }

  if (snapshot.budgetUtilization > 0) {
    insights.push({
      id: "budget-utilization",
      title: `Budget Utilization at ${snapshot.budgetUtilization.toFixed(1)}%`,
      category: "budget",
      severity:
        snapshot.budgetUtilization >= 95
          ? "warning"
          : snapshot.budgetUtilization >= 80
            ? "info"
            : "positive",
      summary: `Your current monthly budget is ${snapshot.budgetUtilization.toFixed(1)}% utilized based on recorded expenses.`,
      recommendation:
        snapshot.budgetUtilization >= 95
          ? "You are close to or over your monthly budget cap. Check category-level overruns in the Budgets page."
          : "Keep tracking transactions regularly so category alerts stay accurate.",
    });
  }

  if (snapshot.totalDebt > 0) {
    const debtToAssets =
      snapshot.totalBalance + snapshot.totalInvestments > 0
        ? calculatePercentage(snapshot.totalDebt, snapshot.totalBalance + snapshot.totalInvestments)
        : 100;
    insights.push({
      id: "debt-overview",
      title: `Total Debt Balance: ${fmt(snapshot.totalDebt)}`,
      category: "debt",
      severity: debtToAssets > 50 ? "warning" : "info",
      summary: `Your tracked liabilities equal ${fmt(snapshot.totalDebt)} (${debtToAssets.toFixed(1)}% relative to tracked assets).`,
      recommendation:
        "Compare the Avalanche (highest APR first) and Snowball (smallest balance first) payoff strategies in the Debts module.",
    });
  }

  if (snapshot.totalInvestments > 0) {
    insights.push({
      id: "portfolio-overview",
      title: `Tracked Portfolio: ${fmt(snapshot.totalInvestments)}`,
      category: "portfolio",
      severity: "info",
      summary: `Your manually tracked investments currently total ${fmt(snapshot.totalInvestments)}. Note: prices may include clearly labeled simulated market data if no live API key is configured.`,
      recommendation:
        "Review your asset allocation regularly for diversification. FINVERSE provides informational analytics only and never guarantees investment returns.",
    });
  }

  if (snapshot.activeGoalsCount > 0) {
    insights.push({
      id: "goals-progress",
      title: `Active Savings Goals (${snapshot.goalsProgress.toFixed(1)}% Funded)`,
      category: "savings",
      severity: snapshot.goalsProgress >= 50 ? "positive" : "info",
      summary: `Across ${snapshot.activeGoalsCount} active goal(s), you have funded an average of ${snapshot.goalsProgress.toFixed(1)}% of your targets.`,
      recommendation:
        "Automate regular monthly transfers toward your highest-priority goal to stay on track for your target dates.",
    });
  }

  if (snapshot.monthlyExpenses > 0 && snapshot.totalBalance >= 0) {
    const monthsRunway = snapshot.totalBalance / snapshot.monthlyExpenses;
    insights.push({
      id: "emergency-runway",
      title: `Liquid Runway: ${monthsRunway.toFixed(1)} Months`,
      category: "savings",
      severity: monthsRunway >= 6 ? "positive" : monthsRunway >= 3 ? "info" : "warning",
      summary: `At your current monthly spending of ${fmt(snapshot.monthlyExpenses)}, your liquid balance (${fmt(snapshot.totalBalance)}) covers about ${monthsRunway.toFixed(1)} months.`,
      recommendation:
        monthsRunway >= 3
          ? "Maintaining 3–6 months of liquid expenses helps cushion unexpected income or expense shocks."
          : "Consider building your liquid emergency reserve toward at least 3 months of core expenses.",
    });
  }

  return insights;
}

/**
 * Answers natural-language questions strictly using the user's grounded snapshot.
 */
export function answerFinancialQuestion(question: string, snapshot: FinancialSnapshot): string {
  const q = question.toLowerCase();
  const fmt = (val: number) => formatCurrency(val, snapshot.currency);
  const netWorth = snapshot.totalBalance + snapshot.totalInvestments - snapshot.totalDebt;
  const savingsRate = calculateSavingsRate(snapshot.monthlyIncome, snapshot.monthlyExpenses);

  // Always check transaction-execution guardrail first for safety
  if (
    q.includes("transfer") ||
    q.includes("buy") ||
    q.includes("sell") ||
    q.includes("execute") ||
    (q.includes("pay") && !q.includes("payoff"))
  ) {
    return "For your security, FINVERSE AI Insights is strictly read-only and never executes financial transactions on your behalf. Please use the Transactions, Debts, or Investments pages to record actions manually.";
  }
  if (q.includes("net worth")) {
    return `Based on your recorded accounts and holdings, your estimated net worth is ${fmt(netWorth)} (Account balances: ${fmt(snapshot.totalBalance)} + Investments: ${fmt(snapshot.totalInvestments)} − Debts: ${fmt(snapshot.totalDebt)}).`;
  }
  if (q.includes("save") || q.includes("saving")) {
    const net = snapshot.monthlyIncome - snapshot.monthlyExpenses;
    return `This month your recorded savings rate is ${savingsRate.toFixed(1)}% with a net cash flow of ${fmt(net)} (${fmt(snapshot.monthlyIncome)} income minus ${fmt(snapshot.monthlyExpenses)} expenses).`;
  }
  if (q.includes("spend") || q.includes("expense") || q.includes("category")) {
    if (snapshot.topCategories.length === 0) {
      return "You have no categorized expenses recorded for this month yet.";
    }
    const list = snapshot.topCategories
      .slice(0, 3)
      .map((c, idx) => `${idx + 1}. ${c.name}: ${fmt(c.amount)}`)
      .join(" | ");
    return `Your total recorded monthly expenses are ${fmt(snapshot.monthlyExpenses)}. Top categories: ${list}.`;
  }
  if (q.includes("debt") || q.includes("loan")) {
    return `Your total tracked debt balance is ${fmt(snapshot.totalDebt)}. Visit the Debts page to view amortization schedules and compare Avalanche vs. Snowball payoff timelines.`;
  }
  if (q.includes("invest") || q.includes("portfolio") || q.includes("stock") || q.includes("return")) {
    return `Your tracked investment portfolio value is ${fmt(snapshot.totalInvestments)}. Note: FINVERSE cannot guarantee or predict future investment returns, and holdings without a live market-data API key use clearly labeled simulated prices.`;
  }
  if (q.includes("budget")) {
    return `Your current monthly budget utilization is ${snapshot.budgetUtilization.toFixed(1)}%. You can adjust category caps and alert thresholds on the Budgets page.`;
  }
  if (q.includes("goal")) {
    return `You currently have ${snapshot.activeGoalsCount} active savings goal(s) with an overall progress of ${snapshot.goalsProgress.toFixed(1)}%.`;
  }
  if (q.includes("emergency") || q.includes("runway")) {
    if (snapshot.monthlyExpenses <= 0) {
      return `Your liquid balance is ${fmt(snapshot.totalBalance)}, and no monthly expenses are recorded yet to estimate runway months.`;
    }
    const months = snapshot.totalBalance / snapshot.monthlyExpenses;
    return `Based on ${fmt(snapshot.monthlyExpenses)} in monthly expenses, your liquid balance of ${fmt(snapshot.totalBalance)} represents approximately ${months.toFixed(1)} months of runway.`;
  }

  return `Here is your current grounded snapshot: Net Worth ${fmt(netWorth)} | Liquid Balances ${fmt(snapshot.totalBalance)} | Monthly Income ${fmt(snapshot.monthlyIncome)} | Monthly Expenses ${fmt(snapshot.monthlyExpenses)} | Debt ${fmt(snapshot.totalDebt)} | Investments ${fmt(snapshot.totalInvestments)}. Try asking about "net worth", "top spending", "savings rate", "budget", "debt", or "goals".`;
}
