import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ReportsPage from "@/app/(app)/reports/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("ReportsPage", () => {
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

  it("renders CSV export links and triggers window.print for PDF statement", () => {
    const printSpy = vi.spyOn(window, "print").mockImplementation(() => {});

    act(() => {
      root.render(<ReportsPage />);
    });

    expect(container.querySelector('a[href="/api/reports/export?type=transactions"]')).toBeTruthy();
    expect(container.querySelector('a[href="/api/reports/export?type=accounts"]')).toBeTruthy();
    expect(container.querySelector('a[href="/api/reports/export?type=investments"]')).toBeTruthy();

    const printBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Print")
    );
    act(() => {
      printBtn?.click();
    });
    expect(printSpy).toHaveBeenCalledTimes(1);
  });
});
