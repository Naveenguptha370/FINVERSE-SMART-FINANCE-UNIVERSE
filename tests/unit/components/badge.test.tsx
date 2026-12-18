import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Badge } from "@/components/ui/badge";

describe("Badge component", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders text content and applies semantic color variants", () => {
    render(
      <div>
        <Badge variant="emerald">On Track</Badge>
        <Badge variant="rose" className="custom-alert">
          Over Budget
        </Badge>
      </div>
    );

    const ok = screen.getByText("On Track");
    expect(ok.className).toContain("emerald");

    const alert = screen.getByText("Over Budget");
    expect(alert.className).toContain("rose");
    expect(alert.className).toContain("custom-alert");
  });
});
