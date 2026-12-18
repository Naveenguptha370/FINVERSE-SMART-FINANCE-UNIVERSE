import Decimal from "decimal.js";

// Configure high-precision decimal arithmetic globally for financial math
Decimal.set({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP,
});

export type DecimalInput = Decimal | string | number | { toString(): string } | null | undefined;

export function toDecimal(value: DecimalInput): Decimal {
  if (value === null || value === undefined || value === "") {
    return new Decimal(0);
  }
  if (value instanceof Decimal) {
    return value;
  }
  try {
    return new Decimal(value.toString());
  } catch {
    return new Decimal(0);
  }
}

export function addMoney(a: DecimalInput, b: DecimalInput): Decimal {
  return toDecimal(a).plus(toDecimal(b));
}

export function subMoney(a: DecimalInput, b: DecimalInput): Decimal {
  return toDecimal(a).minus(toDecimal(b));
}

export function mulMoney(a: DecimalInput, b: DecimalInput): Decimal {
  return toDecimal(a).times(toDecimal(b));
}

export function divMoney(a: DecimalInput, b: DecimalInput): Decimal {
  const divisor = toDecimal(b);
  if (divisor.isZero()) return new Decimal(0);
  return toDecimal(a).dividedBy(divisor);
}

export function sumMoney(values: DecimalInput[]): Decimal {
  return values.reduce<Decimal>((acc, val) => acc.plus(toDecimal(val)), new Decimal(0));
}

export function roundMoney(value: DecimalInput, scale = 2): Decimal {
  return toDecimal(value).toDecimalPlaces(scale, Decimal.ROUND_HALF_UP);
}

export function toMoneyString(value: DecimalInput, scale = 2): string {
  return roundMoney(value, scale).toFixed(scale);
}

export function toNumber(value: DecimalInput, scale = 2): number {
  return roundMoney(value, scale).toNumber();
}

/**
 * Clamps a monetary value between inclusive minimum and maximum bounds.
 */
export function clampMoney(value: DecimalInput, min: DecimalInput, max: DecimalInput): Decimal {
  const val = toDecimal(value);
  const minDec = toDecimal(min);
  const maxDec = toDecimal(max);
  if (val.lt(minDec)) return minDec;
  if (val.gt(maxDec)) return maxDec;
  return val;
}

/**
 * Returns true if the value rounds to zero within half-cent precision.
 */
export function isZeroMoney(value: DecimalInput): boolean {
  return roundMoney(value, 2).abs().lte(0.004);
}

export function calculatePercentage(part: DecimalInput, total: DecimalInput): number {
  const t = toDecimal(total);
  if (t.isZero()) return 0;
  return toDecimal(part).dividedBy(t).times(100).toDecimalPlaces(2).toNumber();
}

export function calculateSavingsRate(income: DecimalInput, expenses: DecimalInput): number {
  const inc = toDecimal(income);
  if (inc.lte(0)) return 0;
  const savings = inc.minus(toDecimal(expenses));
  return savings.dividedBy(inc).times(100).toDecimalPlaces(2).toNumber();
}

/**
 * Projects future value using monthly compounding and optional recurring monthly contributions.
 */
export function calculateCompoundGrowth(params: {
  principal: DecimalInput;
  annualRatePct: DecimalInput;
  years: number;
  monthlyContribution?: DecimalInput;
}): number {
  const principal = toDecimal(params.principal);
  const contribution = toDecimal(params.monthlyContribution ?? 0);
  const months = Math.max(0, Math.round(params.years * 12));
  const monthlyRate = toDecimal(params.annualRatePct).dividedBy(100).dividedBy(12);

  let balance = principal;
  for (let i = 0; i < months; i++) {
    balance = balance.times(monthlyRate.plus(1)).plus(contribution);
  }
  return toNumber(balance, 2);
}

/**
 * Calculates Compound Annual Growth Rate (CAGR) as a percentage.
 */
export function calculateCagr(
  startValue: DecimalInput,
  endValue: DecimalInput,
  years: number
): number {
  const start = toDecimal(startValue);
  const end = toDecimal(endValue);
  if (start.lte(0) || end.lte(0) || years <= 0) return 0;
  const ratio = end.dividedBy(start).toNumber();
  const cagr = (Math.pow(ratio, 1 / years) - 1) * 100;
  return toNumber(cagr, 2);
}

export function formatCurrency(
  amount: DecimalInput,
  currency = "USD",
  locale = "en-US",
  options?: { compact?: boolean; hideDecimals?: boolean }
): string {
  const numeric = toNumber(amount, 2);
  try {
    const maxDigits = options?.compact ? 1 : options?.hideDecimals ? 0 : 2;
    const minDigits = options?.compact ? 0 : options?.hideDecimals ? 0 : 2;
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      notation: options?.compact ? "compact" : "standard",
      minimumFractionDigits: minDigits,
      maximumFractionDigits: maxDigits,
    }).format(numeric);
  } catch {
    return `${currency} ${numeric.toFixed(2)}`;
  }
}

export interface AmortizationRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  remainingBalance: number;
}

/**
 * Generates a loan amortization schedule using Decimal arithmetic.
 */
export function calculateAmortizationSchedule(params: {
  principal: DecimalInput;
  annualInterestRate: DecimalInput;
  monthlyPayment: DecimalInput;
  maxMonths?: number;
}): {
  schedule: AmortizationRow[];
  totalInterest: number;
  totalPaid: number;
  monthsToPayoff: number;
} {
  let balance = toDecimal(params.principal);
  const annualRate = toDecimal(params.annualInterestRate).dividedBy(100);
  const monthlyRate = annualRate.dividedBy(12);
  const paymentAmount = toDecimal(params.monthlyPayment);
  const maxMonths = params.maxMonths ?? 360;

  if (balance.lte(0) || paymentAmount.lte(0)) {
    return { schedule: [], totalInterest: 0, totalPaid: 0, monthsToPayoff: 0 };
  }

  const schedule: AmortizationRow[] = [];
  let totalInterest = new Decimal(0);
  let totalPaid = new Decimal(0);

  for (let month = 1; month <= maxMonths && balance.gt(0.005); month++) {
    const interest = balance.times(monthlyRate).toDecimalPlaces(2);
    let actualPayment = paymentAmount;

    if (actualPayment.lte(interest) && month === 1) {
      // Payment does not cover monthly interest; cap to prevent infinite loop
      return {
        schedule: [
          {
            month: 1,
            payment: actualPayment.toNumber(),
            principal: actualPayment.minus(interest).toNumber(),
            interest: interest.toNumber(),
            remainingBalance: balance.plus(interest).minus(actualPayment).toNumber(),
          },
        ],
        totalInterest: interest.toNumber(),
        totalPaid: actualPayment.toNumber(),
        monthsToPayoff: Infinity,
      };
    }

    let principalPaid = actualPayment.minus(interest);
    if (principalPaid.gt(balance)) {
      principalPaid = balance;
      actualPayment = principalPaid.plus(interest);
    }

    balance = balance.minus(principalPaid).toDecimalPlaces(2);
    totalInterest = totalInterest.plus(interest);
    totalPaid = totalPaid.plus(actualPayment);

    schedule.push({
      month,
      payment: actualPayment.toDecimalPlaces(2).toNumber(),
      principal: principalPaid.toDecimalPlaces(2).toNumber(),
      interest: interest.toNumber(),
      remainingBalance: Decimal.max(balance, 0).toNumber(),
    });
  }

  return {
    schedule,
    totalInterest: totalInterest.toDecimalPlaces(2).toNumber(),
    totalPaid: totalPaid.toDecimalPlaces(2).toNumber(),
    monthsToPayoff: schedule.length,
  };
}

/**
 * Escapes CSV cell values to mitigate spreadsheet formula injection (CWE-1236).
 */
export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? "");
  const needsPrefix = /^[=+\-@\t\r]/.test(str);
  const safe = needsPrefix ? `'${str}` : str;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Computes net worth as liquid balances plus investments minus liabilities.
 */
export function calculateNetWorth(params: {
  liquidBalances: DecimalInput;
  investments: DecimalInput;
  liabilities: DecimalInput;
}): number {
  const assets = addMoney(params.liquidBalances, params.investments);
  return toNumber(subMoney(assets, params.liabilities), 2);
}

/**
 * Calculates total debt as a percentage of total assets (capped safely when assets <= 0).
 */
export function calculateDebtToAssetRatio(
  totalDebt: DecimalInput,
  totalAssets: DecimalInput
): number {
  const debt = toDecimal(totalDebt);
  const assets = toDecimal(totalAssets);
  if (debt.lte(0)) return 0;
  if (assets.lte(0)) return 100;
  return calculatePercentage(debt, assets);
}
