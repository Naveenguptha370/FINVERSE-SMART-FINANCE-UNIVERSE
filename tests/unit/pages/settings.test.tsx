import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const setThemeMock = vi.fn();

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "dark", setTheme: setThemeMock }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import SettingsPage from "@/app/(app)/settings/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("SettingsPage", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    setThemeMock.mockReset();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it("renders settings navigation links and persists theme preference updates", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);

    act(() => {
      root.render(<SettingsPage />);
    });

    expect(container.querySelector('a[href="/settings/profile"]')).toBeTruthy();
    expect(container.querySelector('a[href="/settings/security"]')).toBeTruthy();
    expect(container.querySelector('a[href="/api/reports/export?type=transactions"]')).toBeTruthy();

    const lightBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent?.trim().toLowerCase() === "light"
    );
    await act(async () => {
      lightBtn?.click();
    });

    expect(setThemeMock).toHaveBeenCalledWith("light");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/settings",
      expect.objectContaining({
        method: "PATCH",
        body: JSON.stringify({ section: "preferences", data: { theme: "LIGHT" } }),
      })
    );
  });
});
