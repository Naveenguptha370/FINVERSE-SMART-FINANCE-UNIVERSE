import { describe, expect, it } from "vitest";
import {
  calculateGoalRemaining,
  calculateMonthlyPaceRequired,
  estimateGoalCompletionMonths,
} from "@/lib/goals-math";

describe("FINVERSE goals math engine", () => {
  it("computes remaining amount clamped at zero", () => {
    expect(calculateGoalRemaining(10000, 3500)).toBe(6500);
    expect(calculateGoalRemaining(10000, 12000)).toBe(0);
  });

  it("calculates required monthly pace and completion months", () => {
    const now = new Date(2026, 0, 15);
    const targetDate = new Date(2026, 10, 15); // 10 months ahead
    expect(
      calculateMonthlyPaceRequired({
        targetAmount: 10000,
        currentAmount: 2000,
        targetDate,
        now,
      })
    ).toBe(800);

    expect(
      calculateMonthlyPaceRequired({
        targetAmount: 5000,
        currentAmount: 5000,
        targetDate,
        now,
      })
    ).toBe(0);

    expect(
      estimateGoalCompletionMonths({
        targetAmount: 1000,
        currentAmount: 250,
        monthlyContribution: 300,
      })
    ).toBe(3);

    expect(
      estimateGoalCompletionMonths({
        targetAmount: 1000,
        currentAmount: 250,
        monthlyContribution: 0,
      })
    ).toBeNull();
  });
});
