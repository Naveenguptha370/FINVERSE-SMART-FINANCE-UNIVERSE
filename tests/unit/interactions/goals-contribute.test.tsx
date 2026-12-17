import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import GoalsPage from "@/app/(app)/goals/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("GoalsPage contribution modal flow", () => {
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

  it("opens Add Contribution modal and submits POST /api/goals/[id]/contributions", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          goals: [
            {
              id: "g1",
              name: "Vacation",
              description: null,
              targetAmount: 2000,
              currentAmount: 500,
              remaining: 1500,
              progress: 25,
              monthlyPaceRequired: 150,
              currency: "USD",
              targetDate: null,
              category: "Travel",
              status: "ACTIVE",
            },
          ],
        }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ contribution: { id: "c1" } }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ goals: [] }) });

    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<GoalsPage />);
    });

    const contribBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Add Contribution")
    );
    act(() => {
      contribBtn?.click();
    });

    expect(document.body.textContent).toContain("Contribute to Vacation");
    const amountInput = document.body.querySelector(
      'input[placeholder="250.00"]'
    ) as HTMLInputElement;
    const form = document.body.querySelector("form") as HTMLFormElement;

    act(() => {
      const setVal = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setVal?.call(amountInput, "250");
      amountInput.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await act(async () => {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/goals/g1/contributions",
      expect.objectContaining({ method: "POST" })
    );
  });
});
