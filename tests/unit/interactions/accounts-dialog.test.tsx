import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import AccountsPage from "@/app/(app)/accounts/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("AccountsPage create dialog flow", () => {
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

  it("opens Add Account modal and submits POST /api/accounts", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ accounts: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ account: { id: "a_new" } }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ accounts: [] }) });

    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<AccountsPage />);
    });

    expect(container.textContent).toContain("No accounts yet");

    const addBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Add Account")
    );
    act(() => {
      addBtn?.click();
    });

    const nameInput = document.body.querySelector(
      'input[placeholder="Primary Checking"]'
    ) as HTMLInputElement;
    const form = document.body.querySelector("form") as HTMLFormElement;

    act(() => {
      const setVal = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setVal?.call(nameInput, "Travel Savings");
      nameInput.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await act(async () => {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/accounts",
      expect.objectContaining({ method: "POST" })
    );
  });
});
