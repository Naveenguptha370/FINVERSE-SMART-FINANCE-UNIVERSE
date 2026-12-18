import { afterEach, describe, expect, it } from "vitest";
import { EmptyState } from "@/components/ui/badge";
import { renderInDom } from "./render-helper";

describe("EmptyState component", () => {
  const cleanups: (() => void)[] = [];

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.();
  });

  it("renders icon, title, description, and optional action slot", () => {
    const { container, unmount } = renderInDom(
      <EmptyState
        icon={<span data-testid="empty-icon">★</span>}
        title="No Savings Goals Yet"
        description="Create your first goal to start tracking milestones."
        action={<button type="button">Create Goal</button>}
      />
    );
    cleanups.push(unmount);

    expect(container.querySelector('[data-testid="empty-icon"]')).toBeTruthy();
    expect(container.querySelector("h3")?.textContent).toBe("No Savings Goals Yet");
    expect(container.textContent).toContain("Create your first goal");
    expect(container.querySelector("button")?.textContent).toBe("Create Goal");
  });
});
