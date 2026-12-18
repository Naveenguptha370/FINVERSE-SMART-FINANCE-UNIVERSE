import {
  addMoney,
  calculateNetWorth,
  calculatePercentage,
  calculateSavingsRate,
  subMoney,
  toNumber,
  type DecimalInput,
} from "@/lib/money";

export interface AnalyticsTxInput {
  type: "INCOME" | "EXPENSE" | "TRANSFER";
  baseAmount: DecimalInput;
  date: Date;
  categoryName?: string | null;
  merchant?: string | null;
}

export interface MonthlyCashFlowBucket {
  period: string;
  income: number;
  expenses: number;
  netCashFlow: number;
  savingsRate: number;
}

/**
 * Aggregates transactions into YYYY-MM monthly income, expense, net cash-flow, and savings rate buckets.
 */
export function aggregateMonthlyCashFlow(
  transactions: AnalyticsTxInput[]
): MonthlyCashFlowBucket[] {
  const map = new Map<string, { income: number; expenses: number }>();

  for (const tx of transactions) {
    if (tx.type === "TRANSFER") continue;
    const period = `${tx.date.getFullYear()}-${String(tx.date.getMonth() + 1).padStart(2, "0")}`;
    const current = map.get(period) ?? { income: 0, expenses: 0 };
    if (tx.type === "INCOME") {
      current.income = toNumber(addMoney(current.income, tx.baseAmount));
    } else {
      current.expenses = toNumber(addMoney(current.expenses, tx.baseAmount));
    }
    map.set(period, current);
  }

  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, totals]) => ({
      period,
      income: totals.income,
      expenses: totals.expenses,
      netCashFlow: toNumber(subMoney(totals.income, totals.expenses)),
      savingsRate: calculateSavingsRate(totals.income, totals.expenses),
    }));
}

/**
 * Computes expense totals and percentage shares grouped by category name.
 */
export function aggregateCategorySpending(
  transactions: AnalyticsTxInput[]
): { name: string; amount: number; sharePct: number }[] {
  const map = new Map<string, number>();
  let totalExpenses = 0;

  for (const tx of transactions) {
    if (tx.type !== "EXPENSE") continue;
    const key = tx.categoryName?.trim() || "Uncategorized";
    const amt = toNumber(tx.baseAmount);
    totalExpenses = toNumber(addMoney(totalExpenses, amt));
    map.set(key, toNumber(addMoney(map.get(key) ?? 0, amt)));
  }

  return Array.from(map.entries())
    .map(([name, amount]) => ({
      name,
      amount,
      sharePct: calculatePercentage(amount, totalExpenses),
    }))
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Returns top N expense merchants sorted descending by total spend.
 */
export function getTopMerchants(
  transactions: AnalyticsTxInput[],
  limit = 5
): { merchant: string; total: number; count: number }[] {
  const map = new Map<string, { total: number; count: number }>();

  for (const tx of transactions) {
    if (tx.type !== "EXPENSE" || !tx.merchant?.trim()) continue;
    const name = tx.merchant.trim();
    const prev = map.get(name) ?? { total: 0, count: 0 };
    map.set(name, {
      total: toNumber(addMoney(prev.total, tx.baseAmount)),
      count: prev.count + 1,
    });
  }

  return Array.from(map.entries())
    .map(([merchant, stats]) => ({ merchant, ...stats }))
    .sort((a, b) => b.total - a.total)
    .slice(0, Math.max(0, limit));
}

/**
 * Reconstructs historical monthly net worth points backwards from current net worth and cash flow.
 */
export function buildNetWorthSeries(params: {
  currentLiquid: DecimalInput;
  currentInvestments: DecimalInput;
  currentDebt: DecimalInput;
  monthlyFlows: MonthlyCashFlowBucket[];
}): { period: string; netWorth: number }[] {
  const currentNetWorth = calculateNetWorth({
    liquidBalances: params.currentLiquid,
    investments: params.currentInvestments,
    liabilities: params.currentDebt,
  });

  if (params.monthlyFlows.length === 0) return [];

  const sorted = [...params.monthlyFlows].sort((a, b) => a.period.localeCompare(b.period));
  const points: { period: string; netWorth: number }[] = new Array(sorted.length);
  let running = currentNetWorth;

  for (let i = sorted.length - 1; i >= 0; i--) {
    points[i] = { period: sorted[i].period, netWorth: running };
    running = toNumber(subMoney(running, sorted[i].netCashFlow));
  }
  return points;
}
