import { describe, expect, it } from "vitest";
import { calculateAmortizationSchedule } from "@/lib/money";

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
});
