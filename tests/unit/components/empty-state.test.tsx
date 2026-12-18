import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EmptyState } from "@/components/ui/badge";

describe("EmptyState component", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders icon, title, description, and optional action slot", () => {
    render(
      <EmptyState
        icon={<span data-testid="empty-icon">★</span>}
        title="No Savings Goals Yet"
        description="Create your first goal to start tracking milestones."
        action={<button type="button">Create Goal</button>}
      />
    );

    expect(screen.getByTestId("empty-icon")).toBeTruthy();
    expect(screen.getByText("No Savings Goals Yet")).toBeTruthy();
    expect(screen.getByText(/Create your first goal/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create Goal" })).toBeTruthy();
  });
});
