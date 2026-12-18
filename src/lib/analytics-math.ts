import {
  addMoney,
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
