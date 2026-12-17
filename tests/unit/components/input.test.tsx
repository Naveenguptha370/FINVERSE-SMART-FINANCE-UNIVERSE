import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Input, Label, SelectNative, Textarea } from "@/components/ui/input";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("Form input UI primitives", () => {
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

  it("renders Label, Input, Textarea, and SelectNative with attributes and options", () => {
    act(() => {
      root.render(
        <div>
          <Label htmlFor="merchant">Merchant</Label>
          <Input id="merchant" placeholder="FreshMart" defaultValue="Coffee Shop" />
          <Textarea placeholder="Notes" />
          <SelectNative aria-label="Type" defaultValue="INCOME">
            <option value="EXPENSE">Expense</option>
            <option value="INCOME">Income</option>
          </SelectNative>
        </div>
      );
    });

    const label = container.querySelector("label");
    const input = container.querySelector("input");
    const textarea = container.querySelector("textarea");
    const select = container.querySelector("select");

    expect(label?.getAttribute("for")).toBe("merchant");
    expect(label?.textContent).toBe("Merchant");
    expect(input?.value).toBe("Coffee Shop");
    expect(textarea?.getAttribute("placeholder")).toBe("Notes");
    expect(select?.value).toBe("INCOME");
    expect(select?.querySelectorAll("option")).toHaveLength(2);
  });
});
