import { describe, expect, it } from "vitest";
import { formatCurrency } from "@/lib/money";

describe("formatCurrency compact notation", () => {
  it("formats millions and thousands in compact notation without RangeError fallback", () => {
    expect(formatCurrency(1500000, "USD", "en-US", { compact: true })).toBe("$1.5M");
    expect(formatCurrency(2400, "USD", "en-US", { compact: true })).toBe("$2.4K");
    expect(formatCurrency(500, "USD", "en-US", { compact: true })).toBe("$500");
  });
});
