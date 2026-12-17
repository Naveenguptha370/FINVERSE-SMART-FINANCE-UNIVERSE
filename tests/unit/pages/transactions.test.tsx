import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import TransactionsPage from "@/app/(app)/transactions/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("TransactionsPage", () => {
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

  it("loads transactions ledger and handles delete button click", async () => {
    const fetchMock = vi.fn(async (url: RequestInfo | URL) => {
      const s = String(url);
      if (s.startsWith("/api/transactions/tx_1")) {
        return { ok: true, json: async () => ({ success: true }) };
      }
      if (s.startsWith("/api/transactions")) {
        return {
          ok: true,
          json: async () => ({
            transactions: [
              {
                id: "tx_1",
                type: "EXPENSE",
                amount: 48.5,
                currency: "USD",
                description: "Grocery Run",
                merchant: "FreshMart",
                date: "2026-04-10T00:00:00.000Z",
                account: { id: "acc_1", name: "Checking" },
                transferAccount: null,
                category: { id: "cat_1", name: "Groceries", color: "#84cc16" },
              },
            ],
          }),
        };
      }
      if (s === "/api/accounts") {
        return { ok: true, json: async () => ({ accounts: [{ id: "acc_1", name: "Checking" }] }) };
      }
      return { ok: true, json: async () => ({ categories: [{ id: "cat_1", name: "Groceries" }] }) };
    });
    vi.stubGlobal("fetch", fetchMock as unknown as typeof fetch);

    await act(async () => {
      root.render(<TransactionsPage />);
    });

    expect(container.textContent).toContain("Grocery Run");
    expect(container.textContent).toContain("FreshMart");

    const delBtn = container.querySelector(
      'button[aria-label="Delete transaction"]'
    ) as HTMLButtonElement;
    await act(async () => {
      delBtn.click();
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/transactions/tx_1", { method: "DELETE" });
  });
});
