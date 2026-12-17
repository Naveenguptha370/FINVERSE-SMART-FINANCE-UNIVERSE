import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Badge, EmptyState, Progress, Skeleton } from "@/components/ui/badge";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("Badge, Progress, Skeleton, and EmptyState components", () => {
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

  it("renders Badge variants cleanly", () => {
    act(() => {
      root.render(<Badge variant="emerald">On Track</Badge>);
    });
    const badge = container.querySelector("span");
    expect(badge?.textContent).toBe("On Track");
    expect(badge?.className).toContain("emerald");
  });

  it("clamps Progress values between 0 and 100", () => {
    act(() => {
      root.render(<Progress value={145} />);
    });
    expect(container.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow")).toBe(
      "100"
    );

    act(() => {
      root.render(<Progress value={-20} />);
    });
    expect(container.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow")).toBe(
      "0"
    );

    act(() => {
      root.render(<Progress value={42.6} />);
    });
    expect(container.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow")).toBe(
      "43"
    );
  });

  it("renders Skeleton and EmptyState with optional action", () => {
    act(() => {
      root.render(
        <>
          <Skeleton data-testid="loader" className="h-6 w-20" />
          <EmptyState
            icon={<span>Icon</span>}
            title="No data"
            description="Create an entry to begin."
            action={<button type="button">Add Entry</button>}
          />
        </>
      );
    });

    const loader = container.querySelector('[data-testid="loader"]');
    expect(loader?.className).toContain("animate-pulse");
    expect(container.textContent).toContain("No data");
    expect(container.textContent).toContain("Create an entry to begin.");
    expect(container.querySelector("button")?.textContent).toBe("Add Entry");
  });
});
