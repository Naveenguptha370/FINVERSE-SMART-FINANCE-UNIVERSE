import { addMoney, calculatePercentage, sumMoney, toNumber, type DecimalInput } from "@/lib/money";

export interface BudgetCategoryInput {
  categoryId: string;
  limitAmount: DecimalInput;
  alertThreshold: number;
}

export interface BudgetCategoryStatus {
  categoryId: string;
  limitAmount: number;
  spent: number;
  remaining: number;
  utilization: number;
  isAlert: boolean;
  isOver: boolean;
}

/**
 * Evaluates utilization, remaining allowance, and threshold alert flags for a single budget category.
 */
export function computeBudgetCategoryStatus(
  category: BudgetCategoryInput,
  spentAmount: DecimalInput
): BudgetCategoryStatus {
  const limit = toNumber(category.limitAmount);
  const spent = toNumber(spentAmount);
  const utilization = calculatePercentage(spent, limit);
  const remaining = Math.max(0, toNumber(limit - spent));

  return {
    categoryId: category.categoryId,
    limitAmount: limit,
    spent,
    remaining,
    utilization,
    isAlert: limit > 0 && utilization >= category.alertThreshold,
    isOver: limit > 0 && spent > limit,
  };
}

/**
 * Aggregates expense amounts per categoryId using high-precision Decimal math.
 */
export function aggregateSpentByCategory(
  expenses: { categoryId: string | null; baseAmount: DecimalInput }[]
): Map<string, number> {
  const map = new Map<string, number>();
  for (const tx of expenses) {
    if (!tx.categoryId) continue;
    const prev = map.get(tx.categoryId) ?? 0;
    map.set(tx.categoryId, toNumber(addMoney(prev, tx.baseAmount)));
  }
  return map;
}
