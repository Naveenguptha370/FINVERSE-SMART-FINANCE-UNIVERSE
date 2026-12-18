import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  BarChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  LineChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Bar: () => null,
  Line: () => null,
  XAxis: () => null,
  YAxis: () => null,
  CartesianGrid: () => null,
  Tooltip: () => null,
}));

import AnalyticsPage from "@/app/(app)/analytics/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("AnalyticsPage", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    useUIStore.setState({ hideBalances: false });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it("loads analytics summary and switches timeframe when 12M is clicked", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        currency: "USD",
        currentNetWorth: 32000,
        totalAssets: 40000,
        totalLiabilities: 8000,
        monthly: [{ label: "Apr 26", income: 5000, expenses: 3000, net: 2000, savingsRate: 40 }],
        netWorthHistory: [{ label: "Apr 26", netWorth: 32000 }],
        categoryBreakdown: [{ name: "Housing", color: "#6366f1", amount: 1800, percentage: 60 }],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<AnalyticsPage />);
    });

    expect(container.textContent).toContain("$32,000.00");
    expect(container.textContent).toContain("Housing");

    const btn12M = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === "12M"
    );
    await act(async () => {
      btn12M?.click();
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/analytics?months=12");
  });
});
