import { describe, expect, it } from "vitest";
import {
  applyAccountBalanceChange,
  convertToBaseAmount,
  reverseAccountBalanceChange,
} from "@/lib/transaction-math";

describe("FINVERSE transaction balance math", () => {
  it("converts multi-currency transaction amounts using Decimal precision", () => {
    expect(convertToBaseAmount(100, 1.085)).toBe(108.5);
    expect(convertToBaseAmount("49.99", 1)).toBe(49.99);
  });

  it("applies and reverses INCOME, EXPENSE, and TRANSFER balance changes", () => {
    expect(applyAccountBalanceChange(1000, "INCOME", 250)).toBe(1250);
    expect(applyAccountBalanceChange(1000, "EXPENSE", 125.5)).toBe(874.5);
    expect(applyAccountBalanceChange(1000, "TRANSFER", 300)).toBe(700);

    expect(reverseAccountBalanceChange(1250, "INCOME", 250)).toBe(1000);
    expect(reverseAccountBalanceChange(874.5, "EXPENSE", 125.5)).toBe(1000);
    expect(reverseAccountBalanceChange(700, "TRANSFER", 300)).toBe(1000);
  });
});
