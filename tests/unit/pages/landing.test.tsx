import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { getCurrentUserMock } = vi.hoisted(() => ({
  getCurrentUserMock: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/auth", () => ({
  getCurrentUser: getCurrentUserMock,
}));

import HomePage from "@/app/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("HomePage landing page", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    getCurrentUserMock.mockReset();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("shows Sign in and Get Started links when visitor is signed out", async () => {
    getCurrentUserMock.mockResolvedValueOnce(null);
    const ui = await HomePage();
    act(() => {
      root.render(ui);
    });

    expect(container.textContent).toContain("FINVERSE");
    expect(container.querySelector('a[href="/login"]')).toBeTruthy();
    expect(container.querySelector('a[href="/register"]')).toBeTruthy();
  });

  it("shows Open Dashboard link when user is authenticated", async () => {
    getCurrentUserMock.mockResolvedValueOnce({ id: "u1", name: "Alex" });
    const ui = await HomePage();
    act(() => {
      root.render(ui);
    });

    expect(container.querySelector('a[href="/dashboard"]')).toBeTruthy();
  });
});
