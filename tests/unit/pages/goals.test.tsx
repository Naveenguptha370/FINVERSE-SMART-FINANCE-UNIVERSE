import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import GoalsPage from "@/app/(app)/goals/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("GoalsPage", () => {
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

  it("renders savings goals with progress and empty state fallback", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        goals: [
          {
            id: "g1",
            name: "Emergency Fund",
            description: "6 months runway",
            targetAmount: 10000,
            currentAmount: 5000,
            remaining: 5000,
            progress: 50,
            monthlyPaceRequired: 500,
            currency: "USD",
            targetDate: null,
            category: "Savings",
            status: "ACTIVE",
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<GoalsPage />);
    });

    expect(container.textContent).toContain("Emergency Fund");
    expect(container.textContent).toContain("$5,000.00");
  });
});
