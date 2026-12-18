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

/**
 * Computes clamped debt repayment progress percentage relative to original principal.
 */
export function computeDebtPaidPercentage(
  originalBalance: DecimalInput,
  currentBalance: DecimalInput
): number {
  const original = toDecimal(originalBalance);
  if (original.lte(0)) return 0;
  const paid = original.minus(toDecimal(currentBalance));
  const pct = calculatePercentage(paid, original);
  return Math.max(0, Math.min(100, pct));
}

/**
 * Splits a single monthly payment into monthly interest accrued and principal reduction.
 */
export function splitPaymentInterestPrincipal(params: {
  balance: DecimalInput;
  annualInterestRate: DecimalInput;
  paymentAmount: DecimalInput;
}): { interest: number; principal: number; remainingBalance: number } {
  const balance = Decimal.max(0, toDecimal(params.balance));
  const monthlyRate = toDecimal(params.annualInterestRate).dividedBy(100).dividedBy(12);
  const interest = balance.times(monthlyRate).toDecimalPlaces(2);
  const payment = Decimal.max(0, toDecimal(params.paymentAmount));

  const principal = Decimal.min(balance, Decimal.max(0, payment.minus(interest)));
  const remainingBalance = Decimal.max(0, balance.minus(principal)).toDecimalPlaces(2);

  return {
    interest: interest.toNumber(),
    principal: principal.toDecimalPlaces(2).toNumber(),
    remainingBalance: remainingBalance.toNumber(),
  };
}
