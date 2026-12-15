import { describe, expect, it } from "vitest";
import { categoryDeleteSchema, registerSchema, transactionSchema } from "@/lib/validation";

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

  it("requires a category ID for category deletion", () => {
    expect(categoryDeleteSchema.safeParse({ categoryId: "food" }).success).toBe(true);
    expect(categoryDeleteSchema.safeParse({ categoryId: " " }).success).toBe(false);
  });
});
