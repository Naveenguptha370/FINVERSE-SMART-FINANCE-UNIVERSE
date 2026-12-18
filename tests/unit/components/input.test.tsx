import { afterEach, describe, expect, it } from "vitest";
import { Input, Label, SelectNative, Textarea } from "@/components/ui/input";
import { renderInDom } from "./render-helper";

describe("Form input primitives", () => {
  const cleanups: (() => void)[] = [];

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.();
  });

  it("associates Label with Input and supports Textarea and SelectNative", () => {
    const { container, unmount } = renderInDom(
      <div>
        <Label htmlFor="amount-input">Amount</Label>
        <Input id="amount-input" placeholder="0.00" defaultValue="125.00" />
        <Textarea aria-label="Notes" defaultValue="Monthly rent" />
        <SelectNative aria-label="Currency" defaultValue="USD">
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </SelectNative>
      </div>
    );
    cleanups.push(unmount);

    const label = container.querySelector("label");
    expect(label?.getAttribute("for")).toBe("amount-input");

    const input = container.querySelector("input") as HTMLInputElement;
    expect(input.value).toBe("125.00");

    const notes = container.querySelector("textarea") as HTMLTextAreaElement;
    expect(notes.value).toBe("Monthly rent");

    const select = container.querySelector("select") as HTMLSelectElement;
    expect(select.value).toBe("USD");
  });
});
