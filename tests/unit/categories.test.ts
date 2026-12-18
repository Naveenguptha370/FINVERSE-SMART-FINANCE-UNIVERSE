import { describe, expect, it } from "vitest";
import {
  DEFAULT_CATEGORIES,
  findCategoryTemplate,
  getCategoriesByType,
} from "@/lib/default-categories";

describe("FINVERSE default categories", () => {
  it("contains unique slugs and valid hex colors", () => {
    const slugs = DEFAULT_CATEGORIES.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const cat of DEFAULT_CATEGORIES) {
      expect(cat.color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it("filters income and expense categories including shared BOTH entries", () => {
    const income = getCategoriesByType("INCOME");
    const expenses = getCategoriesByType("EXPENSE");
    expect(income.some((c) => c.slug === "salary")).toBe(true);
    expect(income.some((c) => c.slug === "transfers")).toBe(true);
    expect(income.some((c) => c.slug === "housing")).toBe(false);
    expect(expenses.some((c) => c.slug === "housing")).toBe(true);
    expect(expenses.some((c) => c.slug === "investments")).toBe(true);
  });

  it("finds category templates case-insensitively", () => {
    expect(findCategoryTemplate("  GROCERIES ")?.name).toBe("Groceries");
    expect(findCategoryTemplate("nonexistent")).toBeUndefined();
  });
});
