import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const pushMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import SecuritySettingsPage from "@/app/(app)/settings/security/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("SecuritySettingsPage", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it("renders active sessions with Current badge and handles confirmed account deletion", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          currentSessionId: "sess_1",
          sessions: [
            {
              id: "sess_1",
              userAgent: "Chrome Desktop",
              ipAddress: "127.0.0.1",
              lastSeenAt: "2026-04-10T00:00:00.000Z",
            },
          ],
        }),
      })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) });

    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(window, "confirm").mockReturnValue(true);

    await act(async () => {
      root.render(<SecuritySettingsPage />);
    });

    expect(container.textContent).toContain("Chrome Desktop");
    expect(container.textContent).toContain("Current");

    const delBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Delete Account Permanently")
    );
    await act(async () => {
      delBtn?.click();
    });

    expect(fetchMock).toHaveBeenCalledWith("/api/settings", { method: "DELETE" });
    expect(pushMock).toHaveBeenCalledWith("/");
  });
});
