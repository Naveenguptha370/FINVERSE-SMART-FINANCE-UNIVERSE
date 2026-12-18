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

/**
 * Simulates multi-debt repayment using Avalanche (highest APR first) or Snowball (lowest balance first).
 */
export function simulateDebtPayoffStrategy(params: {
  debts: DebtItemInput[];
  strategy: "AVALANCHE" | "SNOWBALL";
  extraMonthlyPayment?: DecimalInput;
  maxMonths?: number;
}): DebtPayoffSimulation {
  const maxMonths = params.maxMonths ?? 600;
  const extraMonthly = Decimal.max(0, toDecimal(params.extraMonthlyPayment ?? 0));

  const state = params.debts
    .filter((d) => !d.isPaidOff && toDecimal(d.currentBalance).gt(0))
    .map((d) => ({
      id: d.id,
      name: d.name,
      balance: toDecimal(d.currentBalance),
      monthlyRate: toDecimal(d.interestRate).dividedBy(100).dividedBy(12),
      interestRate: toDecimal(d.interestRate),
      minPayment: Decimal.max(0, toDecimal(d.minimumPayment)),
      paidOff: false,
    }));

  if (state.length === 0) {
    return {
      strategy: params.strategy,
      monthsToPayoff: 0,
      totalInterestPaid: 0,
      totalPaid: 0,
      payoffOrder: [],
    };
  }

  let totalInterest = new Decimal(0);
  let totalPaid = new Decimal(0);
  const payoffOrder: string[] = [];
  let months = 0;

  while (months < maxMonths && state.some((d) => !d.paidOff)) {
    months += 1;

    // Accrue monthly interest
    for (const debt of state) {
      if (debt.paidOff) continue;
      const interest = debt.balance.times(debt.monthlyRate).toDecimalPlaces(2);
      debt.balance = debt.balance.plus(interest);
      totalInterest = totalInterest.plus(interest);
    }

    // Pay minimum on all active debts first; freed minimums roll into target pool
    let snowballPool = extraMonthly;
    for (const debt of state) {
      if (debt.paidOff) {
        snowballPool = snowballPool.plus(debt.minPayment);
        continue;
      }
      const pay = Decimal.min(debt.balance, debt.minPayment);
      debt.balance = debt.balance.minus(pay);
      totalPaid = totalPaid.plus(pay);
      if (debt.minPayment.gt(pay)) {
        snowballPool = snowballPool.plus(debt.minPayment.minus(pay));
      }
      if (debt.balance.lte(0.005)) {
        debt.balance = new Decimal(0);
        debt.paidOff = true;
        payoffOrder.push(debt.name);
      }
    }

    // Apply rolled-over / extra budget according to strategy order
    while (snowballPool.gt(0.005)) {
      const remaining = state.filter((d) => !d.paidOff);
      if (remaining.length === 0) break;

      remaining.sort((a, b) =>
        params.strategy === "AVALANCHE"
          ? b.interestRate.minus(a.interestRate).toNumber()
          : a.balance.minus(b.balance).toNumber()
      );

      const target = remaining[0];
      const applied = Decimal.min(target.balance, snowballPool);
      target.balance = target.balance.minus(applied);
      snowballPool = snowballPool.minus(applied);
      totalPaid = totalPaid.plus(applied);

      if (target.balance.lte(0.005)) {
        target.balance = new Decimal(0);
        target.paidOff = true;
        payoffOrder.push(target.name);
      }
    }
  }

  return {
    strategy: params.strategy,
    monthsToPayoff: months,
    totalInterestPaid: totalInterest.toDecimalPlaces(2).toNumber(),
    totalPaid: totalPaid.toDecimalPlaces(2).toNumber(),
    payoffOrder,
  };
}

/**
 * Compares Avalanche vs Snowball strategies and computes interest and month savings.
 */
export function comparePayoffStrategies(
  debts: DebtItemInput[],
  extraMonthlyPayment: DecimalInput = 0
): {
  avalanche: DebtPayoffSimulation;
  snowball: DebtPayoffSimulation;
  interestSavedWithAvalanche: number;
  monthsDifference: number;
  recommended: "AVALANCHE" | "SNOWBALL";
} {
  const avalanche = simulateDebtPayoffStrategy({
    debts,
    strategy: "AVALANCHE",
    extraMonthlyPayment,
  });
  const snowball = simulateDebtPayoffStrategy({
    debts,
    strategy: "SNOWBALL",
    extraMonthlyPayment,
  });
  const interestSavedWithAvalanche = new Decimal(snowball.totalInterestPaid)
    .minus(avalanche.totalInterestPaid)
    .toDecimalPlaces(2)
    .toNumber();
  const monthsDifference = snowball.monthsToPayoff - avalanche.monthsToPayoff;

  return {
    avalanche,
    snowball,
    interestSavedWithAvalanche,
    monthsDifference,
    recommended: interestSavedWithAvalanche >= 0 ? "AVALANCHE" : "SNOWBALL",
  };
}
