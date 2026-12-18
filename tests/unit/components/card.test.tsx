import { afterEach, describe, expect, it } from "vitest";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { renderInDom } from "./render-helper";

describe("Card component", () => {
  const cleanups: (() => void)[] = [];

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.();
  });

  it("renders CardHeader, CardTitle, CardDescription, CardContent, and CardFooter", () => {
    const { container, unmount } = renderInDom(
      <Card>
        <CardHeader>
          <CardTitle>Net Worth</CardTitle>
          <CardDescription>Assets minus liabilities</CardDescription>
        </CardHeader>
        <CardContent>$45,000.00</CardContent>
        <CardFooter>Updated today</CardFooter>
      </Card>
    );
    cleanups.push(unmount);

    expect(container.querySelector("h3")?.textContent).toBe("Net Worth");
    expect(container.textContent).toContain("Assets minus liabilities");
    expect(container.textContent).toContain("$45,000.00");
    expect(container.textContent).toContain("Updated today");
  });
});
