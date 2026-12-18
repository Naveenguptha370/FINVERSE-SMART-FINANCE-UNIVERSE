import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button } from "@/components/ui/button";
import { renderInDom } from "./render-helper";

describe("Button component", () => {
  const cleanups: (() => void)[] = [];

  afterEach(() => {
    while (cleanups.length > 0) cleanups.pop()?.();
  });

  it("handles click events, variants, sizes, and disabled state", () => {
    const onClick = vi.fn();
    const { container, unmount } = renderInDom(
      <div>
        <Button variant="destructive" size="sm" onClick={onClick}>
          Delete
        </Button>
        <Button disabled>Disabled Action</Button>
      </div>
    );
    cleanups.push(unmount);

    const buttons = container.querySelectorAll("button");
    const deleteBtn = buttons[0];
    expect(deleteBtn?.className).toContain("bg-rose-600");

    act(() => {
      deleteBtn?.click();
    });
    expect(onClick).toHaveBeenCalledTimes(1);

    const disabledBtn = buttons[1] as HTMLButtonElement;
    expect(disabledBtn.disabled).toBe(true);
  });
});
