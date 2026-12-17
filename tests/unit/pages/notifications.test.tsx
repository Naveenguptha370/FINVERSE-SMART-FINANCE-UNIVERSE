import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import NotificationsPage from "@/app/(app)/notifications/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("NotificationsPage", () => {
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
    vi.restoreAllMocks();
  });

  it("loads notifications, marks all read, and deletes an item", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        notifications: [
          {
            id: "n1",
            type: "GOAL_MILESTONE",
            title: "Goal reached 50%",
            message: "Halfway there!",
            link: "/goals",
            isRead: false,
            createdAt: "2026-04-10T00:00:00.000Z",
          },
        ],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    await act(async () => {
      root.render(<NotificationsPage />);
    });

    expect(container.textContent).toContain("Goal reached 50%");
    expect(container.querySelector('a[href="/goals"]')).toBeTruthy();

    const markAllBtn = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Mark all read")
    );
    await act(async () => {
      markAllBtn?.click();
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/notifications", { method: "PATCH" });

    const delBtn = container.querySelector(
      'button[aria-label="Delete notification"]'
    ) as HTMLButtonElement;
    await act(async () => {
      delBtn.click();
    });
    expect(fetchMock).toHaveBeenCalledWith("/api/notifications/n1", { method: "DELETE" });
  });
});
