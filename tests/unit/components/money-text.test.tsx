import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MoneyText } from "@/components/money-text";
import { useUIStore } from "@/store/ui-store";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("MoneyText component", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    useUIStore.setState({ hideBalances: false });
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("formats positive and negative amounts with optional sign prefix", () => {
    act(() => {
      root.render(<MoneyText amount={1250.5} currency="USD" />);
    });
    expect(container.textContent).toBe("$1,250.50");

    act(() => {
      root.render(<MoneyText amount={250} currency="USD" signed />);
    });
    expect(container.textContent).toBe("+$250.00");

    act(() => {
      root.render(<MoneyText amount={-75.25} currency="USD" signed />);
    });
    expect(container.textContent).toBe("−$75.25");
  });

  it("masks balance when hideBalances is enabled in UI store", () => {
    useUIStore.setState({ hideBalances: true });
    act(() => {
      root.render(<MoneyText amount={9999} className="masked-money" />);
    });
    const span = container.querySelector("span");
    expect(span?.textContent).toBe("••••••");
    expect(span?.className).toContain("masked-money");
  });
});
