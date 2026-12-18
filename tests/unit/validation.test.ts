import { describe, expect, it } from "vitest";
import {
  accountSchema,
  budgetSchema,
  changePasswordSchema,
  currencySchema,
  debtSchema,
  goalContributionSchema,
  goalSchema,
  investmentSchema,
  passwordPolicySchema,
  preferencesUpdateSchema,
  recurringSchema,
  registerSchema,
  transactionSchema,
} from "@/lib/validation";

describe("FINVERSE Zod validation schemas", () => {
  it("enforces strong passwords on registration", () => {
    const weak = registerSchema.safeParse({
      name: "Alex",
      email: "alex@example.com",
      password: "weak",
    });
    expect(weak.success).toBe(false);

    const strong = registerSchema.safeParse({
      name: "Alex Mercer",
      email: "alex@example.com",
      password: "Password123",
      baseCurrency: "usd",
    });
    expect(strong.success).toBe(true);
    if (strong.success) {
      expect(strong.data.baseCurrency).toBe("USD");
    }
  });

  it("requires destination account and prevents self-transfer", () => {
    const missingDest = transactionSchema.safeParse({
      accountId: "acc1",
      type: "TRANSFER",
      amount: 100,
      description: "Move funds",
      date: "2026-01-01",
    });
    expect(missingDest.success).toBe(false);

    const sameAccount = transactionSchema.safeParse({
      accountId: "acc1",
      transferAccountId: "acc1",
      type: "TRANSFER",
      amount: 100,
      description: "Self transfer",
      date: "2026-01-01",
    });
    expect(sameAccount.success).toBe(false);
  });

  it("validates account and recurring transaction payloads", () => {
    const validAccount = accountSchema.safeParse({
      name: "Primary Checking",
      type: "CHECKING",
      balance: "1500.25",
      currency: "eur",
    });
    expect(validAccount.success).toBe(true);
    if (validAccount.success) {
      expect(validAccount.data.currency).toBe("EUR");
      expect(validAccount.data.balance).toBe(1500.25);
    }

    const badRecurring = recurringSchema.safeParse({
      accountId: "acc1",
      amount: -25,
      description: "Rent",
      frequency: "MONTHLY",
      startDate: "2026-01-01",
      nextDueDate: "2026-02-01",
    });
    expect(badRecurring.success).toBe(false);
  });

  it("validates budgets, goals, and goal contributions", () => {
    expect(
      budgetSchema.safeParse({
        name: "May Budget",
        month: 13,
        year: 2026,
        totalLimit: 3000,
      }).success
    ).toBe(false);

    expect(
      budgetSchema.safeParse({
        name: "May Budget",
        month: 5,
        year: 2026,
        totalLimit: 3000,
        categories: [{ categoryId: "cat1", limitAmount: 500 }],
      }).success
    ).toBe(true);

    expect(
      goalSchema.safeParse({ name: "Emergency Fund", targetAmount: 10000 }).success
    ).toBe(true);

    expect(
      goalContributionSchema.safeParse({ amount: 0 }).success
    ).toBe(false);
  });

  it("validates investments, debts, and preferences schemas", () => {
    const inv = investmentSchema.safeParse({
      symbol: " voo ",
      name: "Vanguard S&P 500",
      assetType: "ETF",
      quantity: 10,
      averageCost: 450,
      currentPrice: 510,
    });
    expect(inv.success).toBe(true);
    if (inv.success) {
      expect(inv.data.symbol).toBe("VOO");
    }

    expect(
      debtSchema.safeParse({
        name: "Auto Loan",
        type: "AUTO_LOAN",
        originalBalance: 15000,
        currentBalance: 12000,
        interestRate: 5.5,
        minimumPayment: 320,
      }).success
    ).toBe(true);

    expect(
      preferencesUpdateSchema.safeParse({ theme: "DARK", fiscalMonthStart: 15 }).success
    ).toBe(true);
  });

  it("enforces password complexity rules and uppercases 3-letter currency codes", () => {
    expect(passwordPolicySchema.safeParse("lowercase1").success).toBe(false);
    expect(passwordPolicySchema.safeParse("UPPERCASE1").success).toBe(false);
    expect(passwordPolicySchema.safeParse("NoNumbersHere").success).toBe(false);
    expect(passwordPolicySchema.safeParse("ValidPass9").success).toBe(true);
    expect(currencySchema.parse("inr")).toBe("INR");
    expect(currencySchema.safeParse("US").success).toBe(false);
    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPassword1",
        newPassword: "NewPassword2",
      }).success
    ).toBe(true);
  });
});
