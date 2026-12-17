import { describe, expect, it } from "vitest";
import {
  accountSchema,
  budgetSchema,
  debtPaymentSchema,
  goalContributionSchema,
  profileUpdateSchema,
  registerSchema,
  transactionSchema,
} from "@/lib/validation";

describe("Zod validation boundary and negative-input checks", () => {
  it("enforces password complexity, email normalization, and currency length", () => {
    expect(
      registerSchema.safeParse({
        name: "A",
        email: "invalid-email",
        password: "lowercase1",
      }).success
    ).toBe(false);

    const parsed = registerSchema.parse({
      name: "  Alex Mercer  ",
      email: "  ALEX@EXAMPLE.COM ",
      password: "Password1",
      baseCurrency: "cad",
    });
    expect(parsed.name).toBe("Alex Mercer");
    expect(parsed.email).toBe("alex@example.com");
    expect(parsed.baseCurrency).toBe("CAD");
  });

  it("rejects non-finite, negative, or out-of-range financial inputs", () => {
    expect(
      accountSchema.safeParse({ name: "Test", type: "CASH", interestRate: 101, balance: 0 }).success
    ).toBe(false);
    expect(
      transactionSchema.safeParse({
        accountId: "a1",
        type: "EXPENSE",
        amount: 0,
        description: "Zero",
        date: "2026-04-01",
      }).success
    ).toBe(false);
    expect(
      budgetSchema.safeParse({ name: "B", month: 1, year: 2010, totalLimit: 100 }).success
    ).toBe(false);
    expect(goalContributionSchema.safeParse({ amount: -10 }).success).toBe(false);
    expect(debtPaymentSchema.safeParse({ amount: 0 }).success).toBe(false);
    expect(
      profileUpdateSchema.safeParse({ name: "Alex", baseCurrency: "US", monthlyIncomeTarget: 0 })
        .success
    ).toBe(false);
  });
});
