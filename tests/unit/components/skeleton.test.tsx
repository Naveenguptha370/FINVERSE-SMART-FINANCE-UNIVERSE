import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Skeleton, SkeletonCard } from "@/components/ui/badge";

describe("Skeleton loading primitives", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders Skeleton and accessible SkeletonCard placeholders", () => {
    const { container } = render(
      <div>
        <Skeleton data-testid="single-skeleton" className="h-6 w-24" />
        <SkeletonCard rows={3} />
      </div>
    );

    expect(screen.getByTestId("single-skeleton").className).toContain("animate-pulse");
    const card = screen.getByLabelText("Loading card");
    expect(card.getAttribute("aria-busy")).toBe("true");
    expect(container.querySelectorAll(".animate-pulse").length).toBe(6);
  });
});
