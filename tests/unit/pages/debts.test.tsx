import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import DebtsPage from "@/app/(app)/debts/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("DebtsPage", () => {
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

  it("renders debt summary KPIs and active loan cards", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        summary: { totalDebt: 12000, totalMinPayment: 400, weightedApr: 6.25 },
        debts: [
          {
            id: "d1",
            name: "Auto Loan",
            lender: "Credit Union",
            type: "AUTO_LOAN",
            originalBalance: 20000,
            currentBalance: 12000,
            interestRate: 6.25,
            minimumPayment: 400,
            paidPct: 40,
            monthsToPayoff: 33,
            projectedInterest: 1100,
            isPaidOff: false,
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<DebtsPage />);
    });

    expect(container.textContent).toContain("Auto Loan");
    expect(container.textContent).toContain("6.25%");
    expect(container.textContent).toContain("$12,000.00");
  });
});
