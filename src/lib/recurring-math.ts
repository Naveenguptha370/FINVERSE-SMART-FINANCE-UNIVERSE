import { mulMoney, sumMoney, toNumber, type DecimalInput } from "@/lib/money";

export type RecurringFrequency =
  | "DAILY"
  | "WEEKLY"
  | "BIWEEKLY"
  | "MONTHLY"
  | "QUARTERLY"
  | "YEARLY";

/**
 * Advances a recurring transaction due date by one period.
 */
export function computeNextDueDate(current: Date, frequency: RecurringFrequency): Date {
  const next = new Date(current.getTime());
  switch (frequency) {
    case "DAILY":
      next.setDate(next.getDate() + 1);
      break;
    case "WEEKLY":
      next.setDate(next.getDate() + 7);
      break;
    case "BIWEEKLY":
      next.setDate(next.getDate() + 14);
      break;
    case "MONTHLY":
      next.setMonth(next.getMonth() + 1);
      break;
    case "QUARTERLY":
      next.setMonth(next.getMonth() + 3);
      break;
    case "YEARLY":
      next.setFullYear(next.getFullYear() + 1);
      break;
  }
  return next;
}

const ANNUAL_MULTIPLIER: Record<RecurringFrequency, number> = {
  DAILY: 365,
  WEEKLY: 52,
  BIWEEKLY: 26,
  MONTHLY: 12,
  QUARTERLY: 4,
  YEARLY: 1,
};

/**
 * Checks whether a recurring bill due date falls within [now, now + days].
 */
export function isDueWithinDays(dueDate: Date, days: number, now: Date = new Date()): boolean {
  const diffMs = dueDate.getTime() - now.getTime();
  return diffMs >= 0 && diffMs <= days * 24 * 60 * 60 * 1000;
}

/**
 * Annualizes a recurring item's amount based on its frequency.
 */
export function annualizeRecurringAmount(
  amount: DecimalInput,
  frequency: RecurringFrequency
): number {
  return toNumber(mulMoney(amount, ANNUAL_MULTIPLIER[frequency]));
}

/**
 * Sums annualized costs across a collection of active recurring items.
 */
export function estimateTotalAnnualRecurring(
  items: { amount: DecimalInput; frequency: RecurringFrequency; isActive?: boolean }[]
): number {
  const active = items.filter((item) => item.isActive !== false);
  return toNumber(sumMoney(active.map((i) => annualizeRecurringAmount(i.amount, i.frequency))));
}
