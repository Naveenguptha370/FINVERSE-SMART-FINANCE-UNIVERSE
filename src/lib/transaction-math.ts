import { addMoney, mulMoney, subMoney, toNumber, type DecimalInput } from "@/lib/money";

export type TransactionDirection = "INCOME" | "EXPENSE" | "TRANSFER";

/**
 * Converts a native transaction amount into base currency using Decimal math.
 */
export function convertToBaseAmount(amount: DecimalInput, exchangeRate: DecimalInput = 1): number {
  return toNumber(mulMoney(amount, exchangeRate));
}

/**
 * Applies a transaction's balance impact to a source account.
 */
export function applyAccountBalanceChange(
  currentBalance: DecimalInput,
  type: TransactionDirection,
  amount: DecimalInput
): number {
  if (type === "INCOME") {
    return toNumber(addMoney(currentBalance, amount));
  }
  return toNumber(subMoney(currentBalance, amount));
}

/**
 * Reverses a previously posted transaction's balance impact on an account.
 */
export function reverseAccountBalanceChange(
  currentBalance: DecimalInput,
  type: TransactionDirection,
  amount: DecimalInput
): number {
  if (type === "INCOME") {
    return toNumber(subMoney(currentBalance, amount));
  }
  return toNumber(addMoney(currentBalance, amount));
}
