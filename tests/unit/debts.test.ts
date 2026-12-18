import { describe, expect, it } from "vitest";
import { calculateAmortizationSchedule } from "@/lib/money";
import {
  calculateWeightedApr,
  comparePayoffStrategies,
  computeDebtPaidPercentage,
  simulateDebtPayoffStrategy,
  splitPaymentInterestPrincipal,
} from "@/lib/debt-strategy";

describe("FINVERSE debt amortization and payoff strategies", () => {
  it("returns empty schedule for zero principal or zero monthly payment", () => {
    expect(
      calculateAmortizationSchedule({
        principal: 0,
        annualInterestRate: 8,
        monthlyPayment: 200,
      })
    ).toEqual({ schedule: [], totalInterest: 0, totalPaid: 0, monthsToPayoff: 0 });

    expect(
      calculateAmortizationSchedule({
        principal: 5000,
        annualInterestRate: 8,
        monthlyPayment: 0,
      })
    ).toEqual({ schedule: [], totalInterest: 0, totalPaid: 0, monthsToPayoff: 0 });
  });

  it("caps schedule and returns Infinity months when payment cannot cover monthly interest", () => {
    const res = calculateAmortizationSchedule({
      principal: 10000,
      annualInterestRate: 24,
      monthlyPayment: 100,
    });
    expect(res.monthsToPayoff).toBe(Infinity);
    expect(res.schedule).toHaveLength(1);
    expect(res.schedule[0]?.interest).toBe(200);
  });

  it("computes balance-weighted APR, paid percentage, and payment splits", () => {
    const weighted = calculateWeightedApr([
      { id: "d1", name: "Card", currentBalance: 2000, interestRate: 20, minimumPayment: 100 },
      { id: "d2", name: "Auto", currentBalance: 6000, interestRate: 4, minimumPayment: 200 },
      { id: "d3", name: "Closed", currentBalance: 0, interestRate: 15, minimumPayment: 50, isPaidOff: true },
    ]);
    expect(weighted).toBe(8);

    expect(computeDebtPaidPercentage(10000, 2500)).toBe(75);
    expect(computeDebtPaidPercentage(0, 0)).toBe(0);

    const split = splitPaymentInterestPrincipal({
      balance: 1200,
      annualInterestRate: 12,
      paymentAmount: 212,
    });
    expect(split).toEqual({ interest: 12, principal: 200, remainingBalance: 1000 });
  });

  it("orders Avalanche by highest APR and Snowball by lowest balance", () => {
    const debts = [
      { id: "d1", name: "Small Low APR", currentBalance: 1000, interestRate: 5, minimumPayment: 50 },
      { id: "d2", name: "Large High APR", currentBalance: 5000, interestRate: 22, minimumPayment: 150 },
    ];
    const avalanche = simulateDebtPayoffStrategy({
      debts,
      strategy: "AVALANCHE",
      extraMonthlyPayment: 300,
    });
    const snowball = simulateDebtPayoffStrategy({
      debts,
      strategy: "SNOWBALL",
      extraMonthlyPayment: 300,
    });

    expect(snowball.payoffOrder[0]).toBe("Small Low APR");
    expect(avalanche.totalInterestPaid).toBeLessThanOrEqual(snowball.totalInterestPaid);
  });

  it("compares payoff strategies and handles empty active debt lists", () => {
    const empty = comparePayoffStrategies([]);
    expect(empty.avalanche.monthsToPayoff).toBe(0);
    expect(empty.interestSavedWithAvalanche).toBe(0);
    expect(empty.recommended).toBe("AVALANCHE");

    const comparison = comparePayoffStrategies(
      [
        { id: "d1", name: "Card A", currentBalance: 1500, interestRate: 24, minimumPayment: 60 },
        { id: "d2", name: "Loan B", currentBalance: 3000, interestRate: 6, minimumPayment: 100 },
      ],
      250
    );
    expect(comparison.avalanche.monthsToPayoff).toBeGreaterThan(0);
    expect(comparison.interestSavedWithAvalanche).toBeGreaterThanOrEqual(0);
  });
});
