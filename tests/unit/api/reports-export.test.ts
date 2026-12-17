// @vitest-environment node
import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { requireUserMock, accountFindManyMock, investmentFindManyMock, transactionFindManyMock } =
  vi.hoisted(() => ({
    requireUserMock: vi.fn(),
    accountFindManyMock: vi.fn(),
    investmentFindManyMock: vi.fn(),
    transactionFindManyMock: vi.fn(),
  }));

vi.mock("@/lib/auth", () => ({
  requireUser: requireUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    account: { findMany: accountFindManyMock },
    investment: { findMany: investmentFindManyMock },
    transaction: { findMany: transactionFindManyMock },
  },
}));

import { GET } from "@/app/api/reports/export/route";

describe("GET /api/reports/export", () => {
  beforeEach(() => {
    requireUserMock.mockReset().mockResolvedValue({ id: "user_1" });
    accountFindManyMock.mockReset();
    investmentFindManyMock.mockReset();
    transactionFindManyMock.mockReset();
  });

  it("exports transactions CSV with CWE-1236 formula injection escaping", async () => {
    transactionFindManyMock.mockResolvedValueOnce([
      {
        date: new Date("2026-04-10T00:00:00.000Z"),
        type: "EXPENSE",
        description: "=CMD|' /C calc'!A0",
        merchant: "+EvilCorp",
        category: { name: "Utilities" },
        account: { name: "Checking" },
        currency: "USD",
        amount: "99.50",
      },
    ]);

    const res = await GET(
      new NextRequest("http://localhost:3000/api/reports/export?type=transactions")
    );
    const csv = await res.text();

    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/csv");
    expect(res.headers.get("content-disposition")).toContain("finverse-transactions-");
    expect(csv).toContain("\"'=CMD|' /C calc'!A0\"");
    expect(csv).toContain('"\'+EvilCorp"');
  });

  it("exports accounts and investments CSV formats", async () => {
    accountFindManyMock.mockResolvedValueOnce([
      {
        name: "Savings",
        type: "SAVINGS",
        institution: "FinBank",
        currency: "USD",
        balance: "2500",
        interestRate: "4.25",
        isArchived: false,
      },
    ]);
    const accRes = await GET(
      new NextRequest("http://localhost:3000/api/reports/export?type=accounts")
    );
    expect(await accRes.text()).toContain('"Savings","SAVINGS","FinBank","USD","2500.00"');

    investmentFindManyMock.mockResolvedValueOnce([
      {
        symbol: "VTI",
        name: "Vanguard ETF",
        assetType: "ETF",
        quantity: "10",
        averageCost: "220",
        currentPrice: "260",
        isSimulatedData: true,
      },
    ]);
    const invRes = await GET(
      new NextRequest("http://localhost:3000/api/reports/export?type=investments")
    );
    expect(await invRes.text()).toContain(
      '"VTI","Vanguard ETF","ETF","10","220.00","260.00","true"'
    );
  });
});
