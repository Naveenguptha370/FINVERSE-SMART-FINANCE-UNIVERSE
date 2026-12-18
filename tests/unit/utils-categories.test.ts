import { describe, expect, it } from "vitest";
import { DEFAULT_CATEGORIES } from "@/lib/default-categories";
import { cn, formatShortDate, getInitials, getMonthName, slugify } from "@/lib/utils";

describe("FINVERSE UI helpers and default categories", () => {
  it("merges Tailwind class names cleanly via cn", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
    expect(cn("text-sm", false && "hidden", "font-medium")).toBe("text-sm font-medium");
  });

  it("creates clean URL-safe slugs", () => {
    expect(slugify("Food & Dining")).toBe("food-dining");
    expect(slugify("  Other Income!! ")).toBe("other-income");
  });

  it("extracts up to two uppercase initials from full names", () => {
    expect(getInitials("Alex Mercer")).toBe("AM");
    expect(getInitials("Nagaraju")).toBe("N");
    expect(getInitials("Ada Lovelace Byron")).toBe("AL");
    expect(getInitials("")).toBe("");
  });

  it("formats short dates and month names consistently", () => {
    expect(formatShortDate(new Date(2026, 0, 15))).toBe("Jan 15, 2026");
    expect(getMonthName(1)).toBe("January");
    expect(getMonthName(12)).toBe("December");
  });

  it("defines valid, unique default categories across income and expense types", () => {
    expect(DEFAULT_CATEGORIES.length).toBeGreaterThanOrEqual(15);

    const slugs = new Set(DEFAULT_CATEGORIES.map((c) => c.slug));
    expect(slugs.size).toBe(DEFAULT_CATEGORIES.length);

    for (const cat of DEFAULT_CATEGORIES) {
      expect(cat.name.trim().length).toBeGreaterThan(0);
      expect(["INCOME", "EXPENSE", "BOTH"]).toContain(cat.type);
      expect(cat.color).toMatch(/^#[0-9a-f]{6}$/i);
      expect(cat.icon.trim().length).toBeGreaterThan(0);
    }
  });
});
