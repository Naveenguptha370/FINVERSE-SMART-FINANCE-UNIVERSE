import { calculatePercentage, divMoney, subMoney, toDecimal, toNumber, type DecimalInput } from "@/lib/money";

export const GOAL_MILESTONES = [25, 50, 75, 100] as const;

export type GoalMilestone = (typeof GOAL_MILESTONES)[number];

/**
 * Calculates remaining amount needed for a financial goal (never negative).
 */
export function calculateGoalRemaining(
  targetAmount: DecimalInput,
  currentAmount: DecimalInput
): number {
  const remaining = subMoney(targetAmount, currentAmount);
  return Math.max(0, toNumber(remaining));
}

/**
 * Computes monthly contribution pace required to hit targetAmount by targetDate.
 */
export function calculateMonthlyPaceRequired(params: {
  targetAmount: DecimalInput;
  currentAmount: DecimalInput;
  targetDate: Date | null | undefined;
  now?: Date;
}): number {
  if (!params.targetDate) return 0;
  const remaining = subMoney(params.targetAmount, params.currentAmount);
  if (remaining.lte(0)) return 0;

  const now = params.now ?? new Date();
  const months = Math.max(
    1,
    (params.targetDate.getFullYear() - now.getFullYear()) * 12 +
      (params.targetDate.getMonth() - now.getMonth())
  );
  return toNumber(divMoney(remaining, months));
}

/**
 * Estimates months remaining to reach targetAmount at a fixed monthly contribution pace.
 */
export function estimateGoalCompletionMonths(params: {
  targetAmount: DecimalInput;
  currentAmount: DecimalInput;
  monthlyContribution: DecimalInput;
}): number | null {
  const remaining = subMoney(params.targetAmount, params.currentAmount);
  if (remaining.lte(0)) return 0;
  const monthly = toDecimal(params.monthlyContribution);
  if (monthly.lte(0)) return null;
  return Math.ceil(remaining.dividedBy(monthly).toNumber());
}

/**
 * Detects newly crossed goal percentage milestones (25%, 50%, 75%, 100%) after a contribution.
 */
export function detectReachedMilestones(params: {
  previousAmount: DecimalInput;
  newAmount: DecimalInput;
  targetAmount: DecimalInput;
}): GoalMilestone[] {
  const prevPct = calculatePercentage(params.previousAmount, params.targetAmount);
  const nextPct = calculatePercentage(params.newAmount, params.targetAmount);
  return GOAL_MILESTONES.filter((m) => prevPct < m && nextPct >= m);
}
