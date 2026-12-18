import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { StatCard } from "@/components/ui/stat-card";

describe("StatCard component", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders title, KPI value, trend badge, subtitle, and icon", () => {
    render(
      <StatCard
        title="Monthly Savings"
        value="$2,400.00"
        trendLabel="+14.2%"
        trendVariant="emerald"
        subtitle="vs last month"
        icon={<span data-testid="stat-icon">$</span>}
      />
    );

    expect(screen.getByText("Monthly Savings")).toBeTruthy();
    expect(screen.getByText("$2,400.00")).toBeTruthy();
    expect(screen.getByText("+14.2%")).toBeTruthy();
    expect(screen.getByText("vs last month")).toBeTruthy();
    expect(screen.getByTestId("stat-icon")).toBeTruthy();
  });
});
