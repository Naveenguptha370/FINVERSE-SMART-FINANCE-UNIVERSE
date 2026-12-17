import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import BudgetsPage from "@/app/(app)/budgets/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("BudgetsPage empty state and configure modal flow", () => {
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

  it("renders empty state when no budget exists and saves monthly budget via dialog", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ month: 4, year: 2026, totalSpent: 0, currency: "USD", budget: null }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ budget: { id: "b1" } }) })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ month: 4, year: 2026, totalSpent: 0, currency: "USD", budget: null }),
      });

    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<BudgetsPage />);
    });

    expect(container.textContent).toContain("No budget set for this month");

    const openBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Set Monthly Budget")
    );
    act(() => {
      openBtn?.click();
    });

    const form = document.body.querySelector("form") as HTMLFormElement;
    expect(document.body.textContent).toContain("Configure Monthly Budget");

    await act(async () => {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/budgets",
      expect.objectContaining({ method: "POST" })
    );
  });
});
