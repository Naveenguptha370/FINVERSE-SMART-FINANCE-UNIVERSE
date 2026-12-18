import { describe, expect, it } from "vitest";
import {
  cn,
  formatShortDate,
  getInitials,
  getMonthDateRange,
  getMonthName,
  getPreviousMonth,
  safeParseNumber,
  slugify,
  truncateText,
} from "@/lib/utils";

describe("FINVERSE shared utilities", () => {
  it("merges Tailwind class names deterministically", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  it("slugifies labels into URL-safe identifiers", () => {
    expect(slugify("Food & Dining!")).toBe("food-dining");
    expect(slugify("  Credit_Card  ")).toBe("credit-card");
  });

  it("extracts uppercase initials from full names", () => {
    expect(getInitials("Alex Mercer")).toBe("AM");
    expect(getInitials("Nagaraju")).toBe("N");
    expect(getInitials("")).toBe("");
  });

  it("formats dates and month boundaries cleanly", () => {
    expect(formatShortDate("2026-03-15T12:00:00Z")).toContain("2026");
    expect(getMonthName(1)).toBe("January");
    const feb = getMonthDateRange(2, 2024);
    expect(feb.start.getDate()).toBe(1);
    expect(feb.end.getDate()).toBe(29);
    expect(getPreviousMonth(1, 2026)).toEqual({ month: 12, year: 2025 });
    expect(getPreviousMonth(6, 2026)).toEqual({ month: 5, year: 2026 });
  });

  it("truncates text and safely parses numbers", () => {
    expect(truncateText("Hello World", 20)).toBe("Hello World");
    expect(truncateText("Hello World", 8)).toBe("Hello...");
    expect(truncateText("Hi", 2)).toBe("Hi");
    expect(safeParseNumber("42.5")).toBe(42.5);
    expect(safeParseNumber("not-a-number", -1)).toBe(-1);
    expect(safeParseNumber(Infinity, 0)).toBe(0);
  });
});
