import { describe, expect, it } from "vitest";
import {
  aggregateSpentByCategory,
  computeBudgetCategoryStatus,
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
});
