import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

describe("Card component", () => {
  afterEach(() => {
    cleanup();
  });

  it("renders CardHeader, CardTitle, CardDescription, CardContent, and CardFooter", () => {
    render(
      <Card>
        <CardHeader>
          <CardTitle>Net Worth</CardTitle>
          <CardDescription>Assets minus liabilities</CardDescription>
        </CardHeader>
        <CardContent>$45,000.00</CardContent>
        <CardFooter>Updated today</CardFooter>
      </Card>
    );

    expect(screen.getByRole("heading", { name: "Net Worth" })).toBeTruthy();
    expect(screen.getByText("Assets minus liabilities")).toBeTruthy();
    expect(screen.getByText("$45,000.00")).toBeTruthy();
    expect(screen.getByText("Updated today")).toBeTruthy();
  });
});
