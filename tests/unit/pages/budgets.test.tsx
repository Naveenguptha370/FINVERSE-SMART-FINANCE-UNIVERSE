import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import BudgetsPage from "@/app/(app)/budgets/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("BudgetsPage", () => {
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

  it("renders monthly budget progress and category alert badges", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        month: 4,
        year: 2026,
        totalSpent: 1500,
        currency: "USD",
        budget: {
          id: "b1",
          name: "Core Plan",
          totalLimit: 3000,
          utilization: 50,
          categories: [
            {
              id: "bc1",
              categoryId: "cat_1",
              limitAmount: 500,
              spent: 450,
              utilization: 90,
              isAlert: true,
              isOver: false,
              category: { name: "Dining", color: "#f59e0b" },
            },
          ],
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<BudgetsPage />);
    });

    expect(container.textContent).toContain("Core Plan");
    expect(container.textContent).toContain("50.0% Used");
    expect(container.textContent).toContain("Dining");
  });
});
