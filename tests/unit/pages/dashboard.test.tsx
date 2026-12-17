import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/dynamic", () => ({
  default: () =>
    function Mock3D({ netWorthLabel }: { netWorthLabel?: string }) {
      return <div data-testid="universe-3d">{netWorthLabel}</div>;
    },
}));

vi.mock("framer-motion", () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
}));

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AreaChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Area: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
}));

import DashboardPage from "@/app/(app)/dashboard/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("DashboardPage", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    useUIStore.setState({ hideBalances: false, show3DUniverse: true });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it("renders dashboard KPIs, cash flow series, upcoming bills, and goals", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        currency: "USD",
        summary: {
          totalBalance: 18000,
          totalIncome: 6500,
          totalExpenses: 4000,
          netCashFlow: 2500,
          savingsRate: 38.5,
          netWorth: 24000,
          totalDebt: 4000,
          budgetLimit: 4500,
          budgetUsagePct: 88.9,
          portfolioValue: 10000,
          portfolioGain: 1500,
          portfolioGainPct: 17.6,
          hasSimulatedInvestments: true,
        },
        cashFlowSeries: [{ month: "Apr", income: 6500, expenses: 4000 }],
        recentTransactions: [
          {
            id: "t1",
            description: "Salary Deposit",
            type: "INCOME",
            amount: 6500,
            date: "2026-04-01T00:00:00.000Z",
            account: { name: "Checking", color: "#3b82f6" },
            category: { name: "Salary", color: "#10b981" },
          },
        ],
        upcomingBills: [
          {
            id: "b1",
            description: "Fiber Internet",
            amount: 70,
            nextDueDate: "2026-04-20T00:00:00.000Z",
            frequency: "MONTHLY",
          },
        ],
        goals: [
          {
            id: "g1",
            name: "Emergency Reserve",
            targetAmount: 10000,
            currentAmount: 5000,
            progress: 50,
            color: "#10b981",
          },
        ],
        investmentsCount: 2,
        accountsCount: 3,
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<DashboardPage />);
    });

    expect(container.textContent).toContain("Salary Deposit");
    expect(container.textContent).toContain("Fiber Internet");
    expect(container.textContent).toContain("Emergency Reserve");
    expect(container.textContent).toContain("$18,000.00");
  });
});
