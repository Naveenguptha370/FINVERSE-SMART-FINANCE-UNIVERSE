import { afterEach, describe, expect, it } from "vitest";
import { StatCard } from "@/components/ui/stat-card";
import { renderInDom } from "./render-helper";

describe("StatCard component", () => {
  const cleanups: (() => void)[] = [];

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.();
  });

  it("renders title, KPI value, trend badge, subtitle, and icon", () => {
    const { container, unmount } = renderInDom(
      <StatCard
        title="Monthly Savings"
        value="$2,400.00"
        trendLabel="+14.2%"
        trendVariant="emerald"
        subtitle="vs last month"
        icon={<span data-testid="stat-icon">$</span>}
      />
    );
    cleanups.push(unmount);

    expect(container.textContent).toContain("Monthly Savings");
    expect(container.textContent).toContain("$2,400.00");
    expect(container.textContent).toContain("+14.2%");
    expect(container.textContent).toContain("vs last month");
    expect(container.querySelector('[data-testid="stat-icon"]')).toBeTruthy();
  });
});
