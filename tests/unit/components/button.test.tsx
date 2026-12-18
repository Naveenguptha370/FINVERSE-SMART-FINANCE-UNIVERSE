import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";

describe("Button component", () => {
  afterEach(() => {
    cleanup();
  });

  it("handles click events, variants, sizes, and disabled state", () => {
    const onClick = vi.fn();
    render(
      <div>
        <Button variant="destructive" size="sm" onClick={onClick}>
          Delete
        </Button>
        <Button disabled>Disabled Action</Button>
      </div>
    );

    const deleteBtn = screen.getByRole("button", { name: "Delete" });
    expect(deleteBtn.className).toContain("bg-rose-600");
    fireEvent.click(deleteBtn);
    expect(onClick).toHaveBeenCalledTimes(1);

    const disabledBtn = screen.getByRole("button", { name: "Disabled Action" }) as HTMLButtonElement;
    expect(disabledBtn.disabled).toBe(true);
  });
});
