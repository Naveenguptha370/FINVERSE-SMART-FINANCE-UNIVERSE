import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("Dialog component", () => {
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

  it("opens on trigger click and closes when Close button is clicked", () => {
    act(() => {
      root.render(
        <Dialog>
          <DialogTrigger asChild>
            <button type="button" data-testid="open-modal">
              Open Modal
            </button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>New Account</DialogTitle>
              <DialogDescription>Add a bank or cash account.</DialogDescription>
            </DialogHeader>
          </DialogContent>
        </Dialog>
      );
    });

    expect(document.body.textContent).not.toContain("New Account");

    const trigger = container.querySelector('[data-testid="open-modal"]') as HTMLButtonElement;
    act(() => {
      trigger.click();
    });
    expect(document.body.textContent).toContain("New Account");
    expect(document.body.textContent).toContain("Add a bank or cash account.");

    const closeBtn = Array.from(document.body.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Close")
    );
    expect(closeBtn).toBeTruthy();
    act(() => {
      closeBtn?.click();
    });
    expect(document.body.textContent).not.toContain("New Account");
  });
});
