// @vitest-environment node
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { getCurrentUserMock, notificationCountMock, redirectMock } = vi.hoisted(() => ({
  getCurrentUserMock: vi.fn(),
  notificationCountMock: vi.fn(),
  redirectMock: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/lib/auth", () => ({
  getCurrentUser: getCurrentUserMock,
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    notification: { count: notificationCountMock },
  },
}));

vi.mock("@/components/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

import AppLayout from "@/app/(app)/layout";

describe("AppLayout server component", () => {
  beforeEach(() => {
    getCurrentUserMock.mockReset();
    notificationCountMock.mockReset();
    redirectMock.mockClear();
  });

  it("redirects unauthenticated users to /login", async () => {
    getCurrentUserMock.mockResolvedValueOnce(null);
    await expect(AppLayout({ children: <div>Child</div> })).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(redirectMock).toHaveBeenCalledWith("/login");
  });

  it("loads unread notification count and passes user props to AppShell", async () => {
    getCurrentUserMock.mockResolvedValueOnce({
      id: "user_1",
      name: "Alex",
      email: "alex@example.com",
      baseCurrency: "USD",
    });
    notificationCountMock.mockResolvedValueOnce(3);

    const element = (await AppLayout({ children: <div>Workspace</div> })) as React.ReactElement<{
      unreadNotifications: number;
      user: { id: string; email: string };
    }>;

    expect(notificationCountMock).toHaveBeenCalledWith({
      where: { userId: "user_1", isRead: false },
    });
    expect(element.props.unreadNotifications).toBe(3);
    expect(element.props.user).toMatchObject({ id: "user_1", email: "alex@example.com" });
  });
});
