import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useUIStore } from "@/store/ui-store";

const pushMock = vi.fn();
const refreshMock = vi.fn();
const setThemeMock = vi.fn();

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/dashboard",
  useRouter: () => ({ push: pushMock, refresh: refreshMock }),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "dark", setTheme: setThemeMock }),
}));

vi.mock("framer-motion", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: {
    aside: ({ children, ...props }: React.HTMLAttributes<HTMLElement>) => (
      <aside {...props}>{children}</aside>
    ),
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { AppShell } from "@/components/app-shell";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("AppShell layout component", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    useUIStore.setState({ sidebarCollapsed: false, mobileNavOpen: false, hideBalances: false });
    pushMock.mockReset();
    refreshMock.mockReset();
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

  it("renders navigation items, user initials, unread badge, and children", () => {
    act(() => {
      root.render(
        <AppShell
          user={{ id: "u1", name: "Alex Mercer", email: "alex@example.com", baseCurrency: "USD" }}
          unreadNotifications={4}
        >
          <section>Main Workspace</section>
        </AppShell>
      );
    });

    expect(container.textContent).toContain("Main Workspace");
    expect(container.textContent).toContain("Alex Mercer");
    expect(container.textContent).toContain("AM");
    expect(container.textContent).toContain("4");
    expect(container.querySelector('a[href="/dashboard"]')).toBeTruthy();
    expect(container.querySelector('a[href="/transactions"]')).toBeTruthy();
  });
});
