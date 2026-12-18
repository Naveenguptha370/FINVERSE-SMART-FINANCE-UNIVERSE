// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, transactionMock } = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  transactionMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: transactionMock,
  },
}));

import { POST } from "@/app/api/onboarding/route";

describe("POST /api/onboarding", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    transactionMock.mockReset();
  });

  it("completes onboarding with user settings, initial account, and primary goal", async () => {
    const userUpdate = vi.fn().mockResolvedValue({});
    const prefUpsert = vi.fn().mockResolvedValue({});
    const accountCreate = vi.fn().mockResolvedValue({});
    const goalCreate = vi.fn().mockResolvedValue({});

    transactionMock.mockImplementationOnce(async (fn) =>
      fn({
        user: { update: userUpdate },
        userPreference: { upsert: prefUpsert },
        account: { create: accountCreate },
        financialGoal: { create: goalCreate },
      })
    );

    const res = await POST(
      new NextRequest("http://localhost:3000/api/onboarding", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          baseCurrency: "eur",
          monthlyIncomeTarget: 5500,
          accountName: "Main Checking",
          accountType: "CHECKING",
          initialBalance: 1200,
          goalName: "Emergency Fund",
          goalTarget: 10000,
        }),
      })
    );

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(userUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "user_1" },
        data: expect.objectContaining({ baseCurrency: "EUR", onboardingCompleted: true }),
      })
    );
    expect(prefUpsert).toHaveBeenCalledTimes(1);
    expect(accountCreate).toHaveBeenCalledTimes(1);
    expect(goalCreate).toHaveBeenCalledTimes(1);
  });

  it("skips account and goal creation when optional names are omitted", async () => {
    const userUpdate = vi.fn().mockResolvedValue({});
    const prefUpsert = vi.fn().mockResolvedValue({});
    const accountCreate = vi.fn();
    const goalCreate = vi.fn();

    transactionMock.mockImplementationOnce(async (fn) =>
      fn({
        user: { update: userUpdate },
        userPreference: { upsert: prefUpsert },
        account: { create: accountCreate },
        financialGoal: { create: goalCreate },
      })
    );

    const res = await POST(
      new NextRequest("http://localhost:3000/api/onboarding", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ baseCurrency: "USD" }),
      })
    );

    expect(res.status).toBe(200);
    expect(accountCreate).not.toHaveBeenCalled();
    expect(goalCreate).not.toHaveBeenCalled();
  });
});
