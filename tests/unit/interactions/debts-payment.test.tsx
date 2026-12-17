import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import DebtsPage from "@/app/(app)/debts/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("DebtsPage record payment modal flow", () => {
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

  it("opens Record Payment modal and submits POST /api/debts/[id]/payments", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          summary: { totalDebt: 5000, totalMinPayment: 200, weightedApr: 8.5 },
          debts: [
            {
              id: "d1",
              name: "Student Loan",
              lender: "EduBank",
              type: "STUDENT_LOAN",
              originalBalance: 10000,
              currentBalance: 5000,
              interestRate: 8.5,
              minimumPayment: 200,
              paidPct: 50,
              monthsToPayoff: 28,
              projectedInterest: 600,
              isPaidOff: false,
            },
          ],
        }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ payment: { id: "p1" } }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          summary: { totalDebt: 4800, totalMinPayment: 200, weightedApr: 8.5 },
          debts: [],
        }),
      });

    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<DebtsPage />);
    });

    const payBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Record Payment")
    );
    act(() => {
      payBtn?.click();
    });

    expect(document.body.textContent).toContain("Record Payment – Student Loan");
    const amountInput = document.body.querySelector('input[placeholder="200"]') as HTMLInputElement;
    const form = document.body.querySelector("form") as HTMLFormElement;

    act(() => {
      const setVal = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setVal?.call(amountInput, "200");
      amountInput.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await act(async () => {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/debts/d1/payments",
      expect.objectContaining({ method: "POST" })
    );
  });
});
