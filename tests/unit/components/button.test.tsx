import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("Button component", () => {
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
  });

  it("renders button variants, handles clicks, and respects disabled state", () => {
    const onClick = vi.fn();
    act(() => {
      root.render(
        <Button variant="destructive" size="sm" onClick={onClick}>
          Delete Item
        </Button>
      );
    });

    const btn = container.querySelector("button");
    expect(btn?.textContent).toBe("Delete Item");
    expect(btn?.className).toContain("bg-rose-600");
    act(() => {
      btn?.click();
    });
    expect(onClick).toHaveBeenCalledTimes(1);

    const disabledClick = vi.fn();
    act(() => {
      root.render(
        <Button disabled onClick={disabledClick}>
          Disabled
        </Button>
      );
    });
    const disabledBtn = container.querySelector("button");
    expect(disabledBtn?.disabled).toBe(true);
    act(() => {
      disabledBtn?.click();
    });
    expect(disabledClick).not.toHaveBeenCalled();
  });

  it("renders child element directly when asChild is true", () => {
    act(() => {
      root.render(
        <Button asChild variant="outline">
          <a href="/accounts">View Accounts</a>
        </Button>
      );
    });
    const link = container.querySelector("a");
    expect(link?.getAttribute("href")).toBe("/accounts");
    expect(link?.className).toContain("border");
  });
});
