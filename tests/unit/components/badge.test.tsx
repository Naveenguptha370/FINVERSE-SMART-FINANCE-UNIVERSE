import { afterEach, describe, expect, it } from "vitest";
import { Badge } from "@/components/ui/badge";
import { renderInDom } from "./render-helper";

describe("Badge component", () => {
  const cleanups: (() => void)[] = [];

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.();
  });

  it("renders text content and applies semantic color variants", () => {
    const { container, unmount } = renderInDom(
      <div>
        <Badge variant="emerald">On Track</Badge>
        <Badge variant="rose" className="custom-alert">
          Over Budget
        </Badge>
      </div>
    );
    cleanups.push(unmount);

    const spans = container.querySelectorAll("span");
    expect(spans[0]?.textContent).toBe("On Track");
    expect(spans[0]?.className).toContain("emerald");
    expect(spans[1]?.textContent).toBe("Over Budget");
    expect(spans[1]?.className).toContain("rose");
    expect(spans[1]?.className).toContain("custom-alert");
  });
});
