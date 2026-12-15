import { describe, expect, it } from "vitest";
import {
  addMoney,
  calculateAmortizationSchedule,
  calculatePercentage,
  calculateSavingsRate,
  escapeCsvCell,
  subMoney,
  sumMoney,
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
    expect(escapeCsvCell("normal text")).toBe('"normal text"');
    expect(escapeCsvCell('quote "inside"')).toBe('"quote ""inside"""');
  });
});
