import Decimal from "decimal.js";
import { calculatePercentage, sumMoney, toDecimal, toNumber, type DecimalInput } from "@/lib/money";

export interface DebtItemInput {
  id: string;
  name: string;
  currentBalance: DecimalInput;
  interestRate: DecimalInput;
  minimumPayment: DecimalInput;
  isPaidOff?: boolean;
}

export interface DebtPayoffSimulation {
  strategy: "AVALANCHE" | "SNOWBALL";
  monthsToPayoff: number;
  totalInterestPaid: number;
  totalPaid: number;
  payoffOrder: string[];
}

/**
 * Computes balance-weighted average APR across active debts.
 */
export function calculateWeightedApr(debts: DebtItemInput[]): number {
  const active = debts.filter((d) => !d.isPaidOff && toDecimal(d.currentBalance).gt(0));
  const totalDebt = toNumber(sumMoney(active.map((d) => d.currentBalance)));
  if (totalDebt <= 0) return 0;

  const weighted = active.reduce((acc, d) => {
    const balance = toDecimal(d.currentBalance);
    const rate = toDecimal(d.interestRate);
    return acc.plus(balance.dividedBy(totalDebt).times(rate));
  }, new Decimal(0));

  return toNumber(weighted, 2);
}
