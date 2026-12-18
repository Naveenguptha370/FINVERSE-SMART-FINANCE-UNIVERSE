import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MoneyText } from "@/components/money-text";
import { useUIStore } from "@/store/ui-store";
import { renderInDom } from "./render-helper";

describe("MoneyText component", () => {
  const cleanups: (() => void)[] = [];

  beforeEach(() => {
    useUIStore.getState().resetUiPreferences();
  });

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.();
  });

  it("renders formatted currency and signed prefixes", () => {
    const pos = renderInDom(<MoneyText amount={1250.5} currency="USD" signed />);
    cleanups.push(pos.unmount);
    expect(pos.container.textContent).toBe("+$1,250.50");

    const neg = renderInDom(<MoneyText amount={-42.25} currency="USD" signed />);
    cleanups.push(neg.unmount);
    expect(neg.container.textContent).toBe("−$42.25");
  });

  it("masks amounts when hideBalances privacy mode is active", () => {
    useUIStore.getState().setHideBalances(true);
    const res = renderInDom(<MoneyText amount={9999} currency="USD" />);
    cleanups.push(res.unmount);
    expect(res.container.textContent).toBe("••••••");
  });
});
