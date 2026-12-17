import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import TransactionsPage from "@/app/(app)/transactions/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("TransactionsPage create modal and transfer toggle flow", () => {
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

  it("opens New Transaction modal, toggles TRANSFER destination selector, and submits POST", async () => {
    const fetchMock = vi.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
      const s = String(url);
      if (s === "/api/transactions" && init?.method === "POST") {
        return { ok: true, json: async () => ({ transaction: { id: "tx_new" } }) };
      }
      if (s.startsWith("/api/transactions")) {
        return { ok: true, json: async () => ({ transactions: [] }) };
      }
      if (s === "/api/accounts") {
        return {
          ok: true,
          json: async () => ({
            accounts: [
              { id: "acc_1", name: "Checking" },
              { id: "acc_2", name: "Savings" },
            ],
          }),
        };
      }
      return { ok: true, json: async () => ({ categories: [{ id: "cat_1", name: "Food" }] }) };
    });

    vi.stubGlobal("fetch", fetchMock as unknown as typeof fetch);

    await act(async () => {
      root.render(<TransactionsPage />);
    });

    const newBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("New Transaction")
    );
    act(() => {
      newBtn?.click();
    });

    expect(document.body.textContent).toContain("Record Transaction");

    const transferBtn = Array.from(document.body.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "TRANSFER"
    );
    act(() => {
      transferBtn?.click();
    });
    expect(document.body.textContent).toContain("To Account");

    const expenseBtn = Array.from(document.body.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "EXPENSE"
    );
    act(() => {
      expenseBtn?.click();
    });

    const amountInput = document.body.querySelector('input[type="number"]') as HTMLInputElement;
    const descInput = document.body.querySelector(
      'input[placeholder="Monthly grocery run"]'
    ) as HTMLInputElement;
    const form = document.body.querySelector("form") as HTMLFormElement;

    act(() => {
      const setVal = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setVal?.call(amountInput, "42.50");
      amountInput.dispatchEvent(new Event("input", { bubbles: true }));
      setVal?.call(descInput, "Coffee Beans");
      descInput.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await act(async () => {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/transactions",
      expect.objectContaining({ method: "POST" })
    );
  });
});
