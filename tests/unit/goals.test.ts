import { describe, expect, it } from "vitest";
import {
  calculateGoalRemaining,
  calculateMonthlyPaceRequired,
  detectReachedMilestones,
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

  it("detects newly crossed milestones without repeating older thresholds", () => {
    expect(
      detectReachedMilestones({
        previousAmount: 200,
        newAmount: 550,
        targetAmount: 1000,
      })
    ).toEqual([25, 50]);

    expect(
      detectReachedMilestones({
        previousAmount: 600,
        newAmount: 1000,
        targetAmount: 1000,
      })
    ).toEqual([75, 100]);

    expect(
      detectReachedMilestones({
        previousAmount: 300,
        newAmount: 450,
        targetAmount: 1000,
      })
    ).toEqual([]);
  });
});
