import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("Card component primitives", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("renders header, title, description, content, and footer slots", () => {
    act(() => {
      root.render(
        <Card className="custom-card">
          <CardHeader>
            <CardTitle>Net Worth</CardTitle>
            <CardDescription>Updated monthly</CardDescription>
          </CardHeader>
          <CardContent>
            <p>$45,000.00</p>
          </CardContent>
          <CardFooter>
            <span>USD</span>
          </CardFooter>
        </Card>
      );
    });

    expect(container.firstElementChild?.className).toContain("custom-card");
    expect(container.querySelector("h3")?.textContent).toBe("Net Worth");
    expect(container.textContent).toContain("Updated monthly");
    expect(container.textContent).toContain("$45,000.00");
    expect(container.textContent).toContain("USD");
  });
});
