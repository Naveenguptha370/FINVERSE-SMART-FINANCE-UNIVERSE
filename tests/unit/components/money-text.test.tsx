import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MoneyText } from "@/components/money-text";
import { useUIStore } from "@/store/ui-store";

describe("MoneyText component", () => {
  beforeEach(() => {
    useUIStore.getState().resetUiPreferences();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders formatted currency and signed prefixes", () => {
    render(<MoneyText amount={1250.5} currency="USD" signed />);
    expect(screen.getByText("+$1,250.50")).toBeTruthy();

    cleanup();
    render(<MoneyText amount={-42.25} currency="USD" signed />);
    expect(screen.getByText("−$42.25")).toBeTruthy();
  });

  it("masks amounts when hideBalances privacy mode is active", () => {
    useUIStore.getState().setHideBalances(true);
    render(<MoneyText amount={9999} currency="USD" />);
    expect(screen.getByText("••••••")).toBeTruthy();
  });
});
