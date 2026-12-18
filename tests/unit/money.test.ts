import { describe, expect, it } from "vitest";
import {
  addMoney,
  calculateAmortizationSchedule,
  calculateCagr,
  calculateCompoundGrowth,
  calculateDebtToAssetRatio,
  calculateNetWorth,
  calculatePercentage,
  calculateSavingsRate,
  clampMoney,
  divMoney,
  escapeCsvCell,
  formatCurrency,
  isZeroMoney,
  mulMoney,
  roundMoney,
  subMoney,
  sumMoney,
  toDecimal,
  toMoneyString,
} from "@/lib/money";

describe("FINVERSE decimal-safe financial math", () => {
  it("avoids IEEE-754 floating point drift on 0.1 + 0.2", () => {
    expect(toMoneyString(addMoney(0.1, 0.2))).toBe("0.30");
  });

  it("sums and subtracts monetary values accurately", () => {
    const total = sumMoney(["19.99", "0.01", "100.50"]);
    expect(toMoneyString(total)).toBe("120.50");
    expect(toMoneyString(subMoney(total, "20.50"))).toBe("100.00");
  });

  it("handles multiplication, division by zero, and half-up rounding", () => {
    expect(toMoneyString(mulMoney("12.345", 2))).toBe("24.69");
    expect(toMoneyString(divMoney(100, 0))).toBe("0.00");
    expect(toMoneyString(divMoney(10, 3))).toBe("3.33");
    expect(roundMoney("1.005", 2).toFixed(2)).toBe("1.01");
    expect(toDecimal(null).toNumber()).toBe(0);
    expect(toDecimal("invalid").toNumber()).toBe(0);
  });

  it("clamps monetary bounds and detects near-zero amounts", () => {
    expect(toMoneyString(clampMoney(-10, 0, 100))).toBe("0.00");
    expect(toMoneyString(clampMoney(150, 0, 100))).toBe("100.00");
    expect(toMoneyString(clampMoney(42.5, 0, 100))).toBe("42.50");
    expect(isZeroMoney("0.001")).toBe(true);
    expect(isZeroMoney("0.01")).toBe(false);
  });

  it("computes percentages safely including division by zero", () => {
    expect(calculatePercentage(25, 100)).toBe(25);
    expect(calculatePercentage(10, 0)).toBe(0);
  });

  it("computes savings rate accurately", () => {
    expect(calculateSavingsRate(5000, 3500)).toBe(30);
    expect(calculateSavingsRate(0, 500)).toBe(0);
    expect(calculateSavingsRate(2000, 2500)).toBe(-25);
  });

  it("generates an accurate amortization schedule", () => {
    const res = calculateAmortizationSchedule({
      principal: 10000,
      annualInterestRate: 6,
      monthlyPayment: 500,
    });
    expect(res.monthsToPayoff).toBe(22);
    expect(res.totalInterest).toBeGreaterThan(500);
    expect(res.schedule.at(-1)?.remainingBalance).toBe(0);
  });

  it("escapes CSV spreadsheet formula injection characters", () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe('"\'=CMD|\' /C calc\'!A0"');
    expect(escapeCsvCell("+1+2")).toBe('"\'+1+2"');
    expect(escapeCsvCell("-100+200")).toBe('"\'-100+200"');
    expect(escapeCsvCell("@SUM(A1:A5)")).toBe('"\'@SUM(A1:A5)"');
    expect(escapeCsvCell("\t=1+1")).toBe('"\'\t=1+1"');
    expect(escapeCsvCell(null)).toBe('""');
    expect(escapeCsvCell("normal text")).toBe('"normal text"');
    expect(escapeCsvCell('quote "inside"')).toBe('"quote ""inside"""');
  });

  it("formats currencies with standard, compact, hideDecimals, and fallback modes", () => {
    expect(formatCurrency(1234.5, "USD")).toBe("$1,234.50");
    expect(formatCurrency(1234.5, "USD", "en-US", { hideDecimals: true })).toBe("$1,235");
    expect(formatCurrency(1500000, "USD", "en-US", { compact: true })).toContain("1.5M");
    expect(formatCurrency(99.5, "INVALID_CODE")).toBe("INVALID_CODE 99.50");
  });

  it("projects compound growth, CAGR, net worth, and debt-to-asset ratio", () => {
    const projected = calculateCompoundGrowth({
      principal: 10000,
      annualRatePct: 12,
      years: 1,
      monthlyContribution: 100,
    });
    expect(projected).toBeGreaterThan(12400);
    expect(calculateCagr(10000, 12100, 2)).toBe(10);
    expect(calculateCagr(0, 12100, 2)).toBe(0);
    expect(calculateNetWorth({ liquidBalances: 15000, investments: 20000, liabilities: 5000 })).toBe(30000);
    expect(calculateDebtToAssetRatio(5000, 25000)).toBe(20);
    expect(calculateDebtToAssetRatio(5000, 0)).toBe(100);
    expect(calculateDebtToAssetRatio(0, 25000)).toBe(0);
  });
});
