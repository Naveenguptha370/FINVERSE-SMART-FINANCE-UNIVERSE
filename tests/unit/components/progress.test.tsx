import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Progress } from "@/components/ui/badge";

describe("Progress component", () => {
  afterEach(() => {
    cleanup();
  });

  it("clamps progress values to 0..100 and sets ARIA attributes", () => {
    render(
      <div>
        <Progress value={145} />
        <Progress value={-15} />
      </div>
    );

    const bars = screen.getAllByRole("progressbar");
    expect(bars[0]?.getAttribute("aria-valuenow")).toBe("100");
    expect(bars[1]?.getAttribute("aria-valuenow")).toBe("0");
    expect(bars[0]?.getAttribute("aria-valuemin")).toBe("0");
    expect(bars[0]?.getAttribute("aria-valuemax")).toBe("100");
  });
});
