// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors";

const { requireUserMock } = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
  destroySession: vi.fn(),
  verifyPassword: vi.fn(),
  hashPassword: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {},
}));

import { GET as getAccounts } from "@/app/api/accounts/route";
import { GET as getAnalytics } from "@/app/api/analytics/route";
import { GET as getBudgets } from "@/app/api/budgets/route";
import { GET as getDashboard } from "@/app/api/dashboard/route";
import { GET as getDebts } from "@/app/api/debts/route";
import { GET as getGoals } from "@/app/api/goals/route";
import { GET as getInvestments } from "@/app/api/investments/route";
import { GET as getNotifications } from "@/app/api/notifications/route";
import { GET as getExport } from "@/app/api/reports/export/route";
import { GET as getSettings } from "@/app/api/settings/route";
import { GET as getTransactions } from "@/app/api/transactions/route";

describe("Authentication enforcement across protected GET endpoints", () => {
  beforeEach(() => {
    requireUserMock
      .mockReset()
      .mockRejectedValue(new AppError("Authentication required.", 401, "UNAUTHORIZED"));
  });

  it("returns 401 UNAUTHORIZED across all protected resource routes when unauthenticated", async () => {
    const responses = await Promise.all([
      getAccounts(),
      getTransactions(new NextRequest("http://localhost:3000/api/transactions")),
      getBudgets(new NextRequest("http://localhost:3000/api/budgets")),
      getGoals(),
      getDebts(),
      getInvestments(),
      getAnalytics(new NextRequest("http://localhost:3000/api/analytics")),
      getDashboard(),
      getExport(new NextRequest("http://localhost:3000/api/reports/export")),
      getSettings(),
      getNotifications(),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(401);
      expect(await res.json()).toMatchObject({ code: "UNAUTHORIZED" });
    }
  });
});
