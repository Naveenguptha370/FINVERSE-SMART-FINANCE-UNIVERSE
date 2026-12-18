import { afterEach, describe, expect, it } from "vitest";
import { Skeleton, SkeletonCard } from "@/components/ui/badge";
import { renderInDom } from "./render-helper";

describe("Skeleton loading primitives", () => {
  const cleanups: (() => void)[] = [];

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.();
  });

  it("renders Skeleton and accessible SkeletonCard placeholders", () => {
    const { container, unmount } = renderInDom(
      <div>
        <Skeleton data-testid="single-skeleton" className="h-6 w-24" />
        <SkeletonCard rows={3} />
      </div>
    );
    cleanups.push(unmount);

    const single = container.querySelector('[data-testid="single-skeleton"]');
    expect(single?.className).toContain("animate-pulse");
    const card = container.querySelector('[aria-label="Loading card"]');
    expect(card?.getAttribute("aria-busy")).toBe("true");
    expect(container.querySelectorAll(".animate-pulse").length).toBe(6);
  });
});
