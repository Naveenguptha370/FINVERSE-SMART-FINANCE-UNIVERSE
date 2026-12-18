import { describe, expect, it } from "vitest";
import {
  calculateAmortizationSchedule,
  divMoney,
  escapeCsvCell,
  formatCurrency,
  mulMoney,
  roundMoney,
  toDecimal,
  toNumber,
} from "@/lib/money";

describe("FINVERSE financial math edge cases", () => {
  it("normalizes null, empty, and malformed values to 0 in toDecimal", () => {
    expect(toDecimal(null).toNumber()).toBe(0);
    expect(toDecimal(undefined).toNumber()).toBe(0);
    expect(toDecimal("").toNumber()).toBe(0);
    expect(toDecimal("not-a-number").toNumber()).toBe(0);
    expect(toDecimal("42.125").toNumber()).toBe(42.125);
  });

  it("handles division by zero, multiplication, and rounding safely", () => {
    expect(divMoney(100, 0).toNumber()).toBe(0);
    expect(toNumber(divMoney(100, 3), 4)).toBe(33.3333);
    expect(toNumber(mulMoney("19.995", 2), 2)).toBe(39.99);
    expect(roundMoney("1.005", 2).toNumber()).toBe(1.01);
  });

  it("formats currencies with standard, hideDecimals, and fallback behavior", () => {
    expect(formatCurrency(1250.5, "USD", "en-US")).toBe("$1,250.50");
    expect(formatCurrency(1250.5, "USD", "en-US", { hideDecimals: true })).toBe("$1,251");
    expect(formatCurrency(99.9, "INVALID_CCY", "en-US")).toBe("INVALID_CCY 99.90");
  });

  it("handles zero-balance and insufficient-payment edge cases in amortization", () => {
    const zeroBalance = calculateAmortizationSchedule({
      principal: 0,
      annualInterestRate: 6,
      monthlyPayment: 500,
    });
    expect(zeroBalance.monthsToPayoff).toBe(0);
    expect(zeroBalance.schedule).toEqual([]);

    const insufficient = calculateAmortizationSchedule({
      principal: 10000,
      annualInterestRate: 24,
      monthlyPayment: 100,
    });
    expect(insufficient.monthsToPayoff).toBe(Infinity);
    expect(insufficient.schedule).toHaveLength(1);
    expect(insufficient.schedule[0].interest).toBe(200);
  });

  it("neutralizes leading tabs, carriage returns, and minus/at signs in CSV exports", () => {
    expect(escapeCsvCell("-100+200")).toBe('"\'-100+200"');
    expect(escapeCsvCell("@SUM(A1:A2)")).toBe('"\'@SUM(A1:A2)"');
    expect(escapeCsvCell("\t=1+1")).toBe('"\'\t=1+1"');
    expect(escapeCsvCell(null)).toBe('""');
  });
});
