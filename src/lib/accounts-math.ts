import { calculatePercentage, sumMoney, toDecimal, toNumber, type DecimalInput } from "@/lib/money";

export type AccountCategoryType = "CASH" | "CHECKING" | "SAVINGS" | "CREDIT_CARD" | "INVESTMENT";

export interface AccountSummaryInput {
  type: AccountCategoryType;
  balance: DecimalInput;
  creditLimit?: DecimalInput;
  includeInTotal?: boolean;
}

/**
 * Computes credit card utilization percentage safely (0..100+ when over limit).
 */
export function calculateCreditUtilization(
  balance: DecimalInput,
  creditLimit: DecimalInput
): number {
  const limit = toDecimal(creditLimit);
  if (limit.lte(0)) return 0;
  const used = toDecimal(balance).abs();
  return calculatePercentage(used, limit);
}

/**
 * Aggregates liquid assets, credit liabilities, and net included balance across accounts.
 */
export function summarizeAccounts(accounts: AccountSummaryInput[]): {
  includedTotal: number;
  liquidAssets: number;
  creditLiabilities: number;
  accountCount: number;
} {
  const included = accounts.filter((a) => a.includeInTotal !== false);
  const assets = included.filter((a) => a.type !== "CREDIT_CARD");
  const credits = included.filter((a) => a.type === "CREDIT_CARD");

  const liquidAssets = toNumber(sumMoney(assets.map((a) => a.balance)));
  const creditLiabilities = toNumber(sumMoney(credits.map((a) => toDecimal(a.balance).abs())));
  const includedTotal = toNumber(sumMoney(included.map((a) => a.balance)));

  return {
    includedTotal,
    liquidAssets,
    creditLiabilities,
    accountCount: accounts.length,
  };
}
