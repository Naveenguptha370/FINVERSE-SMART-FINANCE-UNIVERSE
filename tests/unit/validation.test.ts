import { describe, expect, it } from "vitest";
import {
  budgetUpdateSchema,
  debtUpdateSchema,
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

  it("accepts safe partial debt updates", () => {
    expect(debtUpdateSchema.safeParse({ interestRate: 12.5, dueDay: 15 }).success).toBe(true);
    expect(debtUpdateSchema.safeParse({ currentBalance: 1 }).success).toBe(false);
    expect(debtUpdateSchema.safeParse({ dueDay: 32 }).success).toBe(false);
    expect(debtUpdateSchema.safeParse({}).success).toBe(false);
  });

  it("accepts partial budget updates and rejects duplicate category allocations", () => {
    expect(budgetUpdateSchema.safeParse({ totalLimit: 900 }).success).toBe(true);
    expect(budgetUpdateSchema.safeParse({}).success).toBe(false);
    expect(
      budgetUpdateSchema.safeParse({
        categories: [
          { categoryId: "food", limitAmount: 100 },
          { categoryId: "food", limitAmount: 200 },
        ],
      }).success
    ).toBe(false);
  });
});
