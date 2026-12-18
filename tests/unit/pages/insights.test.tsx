import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import InsightsPage from "@/app/(app)/insights/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("InsightsPage", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it("renders grounded insights, disclaimer, and submits read-only Q&A questions", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          disclaimer: "Informational only — never executes transactions.",
          insights: [
            {
              id: "i1",
              title: "Strong Savings Rate (30.0%)",
              category: "cash_flow",
              severity: "positive",
              summary: "Healthy net cash flow.",
              recommendation: "Keep contributing to goals.",
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ answer: "Your estimated net worth is $30,000.00." }),
      });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<InsightsPage />);
    });

    expect(container.textContent).toContain("Strong Savings Rate (30.0%)");
    expect(container.textContent).toContain("Informational only");

    const input = container.querySelector("input") as HTMLInputElement;
    const form = container.querySelector("form") as HTMLFormElement;
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
      setter?.call(input, "What is my net worth?");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });

    await act(async () => {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/insights",
      expect.objectContaining({ method: "POST" })
    );
    expect(container.textContent).toContain("Your estimated net worth is $30,000.00.");
  });
});
