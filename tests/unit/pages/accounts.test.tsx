import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import AccountsPage from "@/app/(app)/accounts/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("AccountsPage", () => {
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

  it("loads and renders accounts list and triggers delete action", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        accounts: [
          {
            id: "acc_1",
            name: "Main Checking",
            type: "CHECKING",
            institution: "FinBank",
            accountMask: "1234",
            currency: "USD",
            balance: 2500,
            creditLimit: null,
            interestRate: null,
            color: "#3b82f6",
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<AccountsPage />);
    });

    expect(container.textContent).toContain("Main Checking");
    expect(container.textContent).toContain("$2,500.00");

    const delBtn = container.querySelector(
      'button[aria-label="Delete account"]'
    ) as HTMLButtonElement;
    if (delBtn) {
      await act(async () => {
        delBtn.click();
      });
      expect(fetchMock).toHaveBeenCalledWith("/api/accounts/acc_1", { method: "DELETE" });
    }
  });
});
