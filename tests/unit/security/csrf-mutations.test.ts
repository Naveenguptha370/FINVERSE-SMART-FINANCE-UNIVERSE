// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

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

import { POST as postAccount } from "@/app/api/accounts/route";
import { POST as postBudget } from "@/app/api/budgets/route";
import { POST as postDebt } from "@/app/api/debts/route";
import { POST as postGoal } from "@/app/api/goals/route";
import { POST as postInvestment } from "@/app/api/investments/route";
import { POST as postRecurring } from "@/app/api/recurring/route";
import { DELETE as deleteSettings, PATCH as patchSettings } from "@/app/api/settings/route";
import { POST as postTransaction } from "@/app/api/transactions/route";

describe("CSRF same-origin enforcement across state-changing API routes", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1", sessionId: "s1" });
  });

  const makeCrossOriginReq = (path: string, method = "POST") =>
    new NextRequest(`http://localhost:3000${path}`, {
      method,
      headers: {
        origin: "https://evil.example",
        host: "localhost:3000",
        "content-type": "application/json",
      },
      body: method === "DELETE" ? undefined : JSON.stringify({}),
    });

  it("rejects cross-origin mutations with 403 CSRF_REJECTED", async () => {
    const responses = await Promise.all([
      postAccount(makeCrossOriginReq("/api/accounts")),
      postTransaction(makeCrossOriginReq("/api/transactions")),
      postBudget(makeCrossOriginReq("/api/budgets")),
      postGoal(makeCrossOriginReq("/api/goals")),
      postDebt(makeCrossOriginReq("/api/debts")),
      postInvestment(makeCrossOriginReq("/api/investments")),
      postRecurring(makeCrossOriginReq("/api/recurring")),
      patchSettings(makeCrossOriginReq("/api/settings", "PATCH")),
      deleteSettings(makeCrossOriginReq("/api/settings", "DELETE")),
    ]);

    for (const res of responses) {
      expect(res.status).toBe(403);
      expect(await res.json()).toMatchObject({ code: "CSRF_REJECTED" });
    }
  });
});
