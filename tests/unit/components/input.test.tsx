import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Input, Label, SelectNative, Textarea } from "@/components/ui/input";

describe("Form input primitives", () => {
  afterEach(() => {
    cleanup();
  });

  it("associates Label with Input and supports Textarea and SelectNative", () => {
    render(
      <div>
        <Label htmlFor="amount-input">Amount</Label>
        <Input id="amount-input" placeholder="0.00" />
        <Textarea aria-label="Notes" defaultValue="Monthly rent" />
        <SelectNative aria-label="Currency" defaultValue="USD">
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
        </SelectNative>
      </div>
    );

    const input = screen.getByLabelText("Amount") as HTMLInputElement;
    fireEvent.change(input, { target: { value: "125.00" } });
    expect(input.value).toBe("125.00");

    const notes = screen.getByLabelText("Notes") as HTMLTextAreaElement;
    expect(notes.value).toBe("Monthly rent");

    const select = screen.getByLabelText("Currency") as HTMLSelectElement;
    expect(select.value).toBe("USD");
  });
});
