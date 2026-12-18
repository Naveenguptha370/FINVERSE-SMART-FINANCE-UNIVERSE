import { describe, expect, it } from "vitest";
import {
  annualizeRecurringAmount,
  computeNextDueDate,
  estimateTotalAnnualRecurring,
  isDueWithinDays,
} from "@/lib/recurring-math";

describe("FINVERSE recurring transactions math", () => {
  it("advances due dates accurately across all supported frequencies", () => {
    const base = new Date(2026, 0, 10);
    expect(computeNextDueDate(base, "DAILY").getDate()).toBe(11);
    expect(computeNextDueDate(base, "WEEKLY").getDate()).toBe(17);
    expect(computeNextDueDate(base, "BIWEEKLY").getDate()).toBe(24);
    expect(computeNextDueDate(base, "MONTHLY").getMonth()).toBe(1);
    expect(computeNextDueDate(base, "QUARTERLY").getMonth()).toBe(3);
    expect(computeNextDueDate(base, "YEARLY").getFullYear()).toBe(2027);
  });

  it("identifies bills due within the reminder window", () => {
    const now = new Date("2026-05-01T12:00:00Z");
    expect(isDueWithinDays(new Date("2026-05-05T12:00:00Z"), 7, now)).toBe(true);
    expect(isDueWithinDays(new Date("2026-05-12T12:00:00Z"), 7, now)).toBe(false);
    expect(isDueWithinDays(new Date("2026-04-28T12:00:00Z"), 7, now)).toBe(false);
  });

  it("annualizes and sums active recurring expenses", () => {
    expect(annualizeRecurringAmount(15, "MONTHLY")).toBe(180);
    expect(annualizeRecurringAmount(50, "BIWEEKLY")).toBe(1300);
    expect(
      estimateTotalAnnualRecurring([
        { amount: 15, frequency: "MONTHLY", isActive: true },
        { amount: 120, frequency: "YEARLY", isActive: true },
        { amount: 99, frequency: "MONTHLY", isActive: false },
      ])
    ).toBe(300);
  });
});
