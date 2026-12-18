import { describe, expect, it } from "vitest";
import { calculateCreditUtilization, summarizeAccounts } from "@/lib/accounts-math";

describe("FINVERSE accounts math", () => {
  it("calculates credit card utilization safely", () => {
    expect(calculateCreditUtilization(-750, 3000)).toBe(25);
    expect(calculateCreditUtilization(500, 0)).toBe(0);
  });

  it("summarizes included liquid assets and credit liabilities", () => {
    const summary = summarizeAccounts([
      { type: "CHECKING", balance: 4000, includeInTotal: true },
      { type: "SAVINGS", balance: 6000, includeInTotal: true },
      { type: "CREDIT_CARD", balance: -1200, creditLimit: 5000, includeInTotal: true },
      { type: "INVESTMENT", balance: 15000, includeInTotal: false },
    ]);

    expect(summary).toEqual({
      includedTotal: 8800,
      liquidAssets: 10000,
      creditLiabilities: 1200,
      accountCount: 4,
    });
  });
});
