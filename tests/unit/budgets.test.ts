import { describe, expect, it } from "vitest";
import {
  aggregateSpentByCategory,
  computeBudgetCategoryStatus,
  computeBudgetVariance,
  computeTotalAllocated,
  getTriggeredBudgetAlerts,
} from "@/lib/budget-math";

describe("FINVERSE budget utilization engine", () => {
  it("computes category status, utilization, and threshold alert flags", () => {
    const onTrack = computeBudgetCategoryStatus(
      { categoryId: "groceries", limitAmount: 500, alertThreshold: 80 },
      250
    );
    expect(onTrack).toEqual({
      categoryId: "groceries",
      limitAmount: 500,
      spent: 250,
      remaining: 250,
      utilization: 50,
      isAlert: false,
      isOver: false,
    });

    const over = computeBudgetCategoryStatus(
      { categoryId: "dining", limitAmount: 200, alertThreshold: 80 },
      240
    );
    expect(over.isAlert).toBe(true);
    expect(over.isOver).toBe(true);
    expect(over.remaining).toBe(0);
    expect(over.utilization).toBe(120);
  });

  it("aggregates category expenses accurately while skipping uncategorized rows", () => {
    const totals = aggregateSpentByCategory([
      { categoryId: "c1", baseAmount: "19.99" },
      { categoryId: "c1", baseAmount: "0.01" },
      { categoryId: null, baseAmount: "50.00" },
      { categoryId: "c2", baseAmount: 100 },
    ]);
    expect(totals.get("c1")).toBe(20);
    expect(totals.get("c2")).toBe(100);
    expect(totals.size).toBe(2);
  });

  it("computes total allocations, month-over-month variance, and sorted alerts", () => {
    expect(computeTotalAllocated([{ limitAmount: 400 }, { limitAmount: "600.50" }])).toBe(1000.5);
    expect(computeBudgetVariance(1200, 1000)).toEqual({
      delta: 200,
      deltaPct: 20,
      direction: "UP",
    });
    expect(computeBudgetVariance(800, 1000)).toEqual({
      delta: -200,
      deltaPct: -20,
      direction: "DOWN",
    });

    const alerts = getTriggeredBudgetAlerts([
      computeBudgetCategoryStatus({ categoryId: "a", limitAmount: 100, alertThreshold: 80 }, 50),
      computeBudgetCategoryStatus({ categoryId: "b", limitAmount: 100, alertThreshold: 80 }, 85),
      computeBudgetCategoryStatus({ categoryId: "c", limitAmount: 100, alertThreshold: 80 }, 115),
    ]);
    expect(alerts.map((a) => a.categoryId)).toEqual(["c", "b"]);
  });
});
