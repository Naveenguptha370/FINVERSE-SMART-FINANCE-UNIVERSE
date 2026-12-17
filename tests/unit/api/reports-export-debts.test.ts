// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, debtFindManyMock } = vi.hoisted(() => ({
  requireUserMock: vi.fn(),
  debtFindManyMock: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    debt: { findMany: debtFindManyMock },
  },
}));

import { GET } from "@/app/api/reports/export/route";

describe("GET /api/reports/export?type=debts", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    debtFindManyMock.mockReset();
  });

  it("exports debts CSV with formula-safe escaping and download headers", async () => {
    debtFindManyMock.mockResolvedValueOnce([
      {
        name: "=Auto Loan",
        lender: "Credit Union",
        type: "AUTO_LOAN",
        originalBalance: "20000",
        currentBalance: "12000",
        interestRate: "5.5",
        minimumPayment: "350",
        isPaidOff: false,
      },
    ]);

    const res = await GET(new NextRequest("http://localhost:3000/api/reports/export?type=debts"));
    const csv = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toContain("finverse-debts-");
    expect(csv).toContain(
      '"\'=Auto Loan","Credit Union","AUTO_LOAN","20000.00","12000.00","5.5","350.00","false"'
    );
  });
});
