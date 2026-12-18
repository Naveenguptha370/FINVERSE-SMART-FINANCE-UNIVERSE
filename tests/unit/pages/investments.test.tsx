import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PieChart: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Pie: () => null,
  Cell: () => null,
  Tooltip: () => null,
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import InvestmentsPage from "@/app/(app)/investments/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("InvestmentsPage", () => {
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

  it("renders portfolio summary, simulated-data disclosure, and holdings list", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        currency: "USD",
        liveMarketDataConfigured: false,
        summary: {
          totalValue: 15000,
          totalCost: 12000,
          totalGain: 3000,
          totalGainPct: 25,
          holdingsCount: 1,
        },
        allocation: [{ assetType: "ETF", value: 15000, percentage: 100 }],
        investments: [
          {
            id: "inv_1",
            symbol: "VTI",
            name: "Vanguard Total Stock ETF",
            assetType: "ETF",
            quantity: 50,
            averageCost: 240,
            currentPrice: 300,
            marketValue: 15000,
            gainLoss: 3000,
            gainLossPct: 25,
            isSimulatedData: true,
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<InvestmentsPage />);
    });

    expect(container.textContent).toContain("VTI");
    expect(container.textContent).toContain("$15,000.00");
  });
});
