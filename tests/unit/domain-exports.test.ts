import { describe, expect, it } from "vitest";
import * as domain from "@/lib";

describe("FINVERSE domain barrel exports", () => {
  it("exposes core financial math and domain helper functions", () => {
    expect(typeof domain.addMoney).toBe("function");
    expect(typeof domain.comparePayoffStrategies).toBe("function");
    expect(typeof domain.calculateMonthlyPaceRequired).toBe("function");
    expect(typeof domain.computeBudgetCategoryStatus).toBe("function");
    expect(typeof domain.evaluateHolding).toBe("function");
    expect(typeof domain.aggregateMonthlyCashFlow).toBe("function");
    expect(typeof domain.buildSafeCsv).toBe("function");
    expect(typeof domain.generateFinancialInsights).toBe("function");
    expect(typeof domain.summarizeAccounts).toBe("function");
    expect(typeof domain.countUnreadNotifications).toBe("function");
  });
});
