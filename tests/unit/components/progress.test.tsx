import { afterEach, describe, expect, it } from "vitest";
import { Progress } from "@/components/ui/badge";
import { renderInDom } from "./render-helper";

describe("Progress component", () => {
  const cleanups: (() => void)[] = [];

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.();
  });

  it("clamps progress values to 0..100 and sets ARIA attributes", () => {
    const { container, unmount } = renderInDom(
      <div>
        <Progress value={145} />
        <Progress value={-15} />
      </div>
    );
    cleanups.push(unmount);

    const bars = container.querySelectorAll('[role="progressbar"]');
    expect(bars[0]?.getAttribute("aria-valuenow")).toBe("100");
    expect(bars[1]?.getAttribute("aria-valuenow")).toBe("0");
    expect(bars[0]?.getAttribute("aria-valuemin")).toBe("0");
    expect(bars[0]?.getAttribute("aria-valuemax")).toBe("100");
  });
});
