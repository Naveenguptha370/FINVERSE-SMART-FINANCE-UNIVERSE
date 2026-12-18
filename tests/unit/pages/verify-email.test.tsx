import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const searchState = { token: "verify_token_123456" as string | null };

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: (key: string) => (key === "token" ? searchState.token : null),
  }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import VerifyEmailPage from "@/app/verify-email/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("VerifyEmailPage", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    searchState.token = "verify_token_123456";
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it("verifies email token and shows dashboard continuation link", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({}) });
    vi.stubGlobal("fetch", fetchMock);

    act(() => {
      root.render(<VerifyEmailPage />);
    });

    const btn = container.querySelector("button") as HTMLButtonElement;
    expect(btn.textContent).toContain("Verify Email Now");

    await act(async () => {
      btn.click();
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/verify-email",
      expect.objectContaining({ method: "POST" })
    );
    expect(container.textContent).toContain("Your email address has been verified.");
    expect(container.querySelector('a[href="/dashboard"]')).toBeTruthy();
  });

  it("shows inbox guidance when no token is present in URL", () => {
    searchState.token = null;
    act(() => {
      root.render(<VerifyEmailPage />);
    });
    expect(container.textContent).toContain("Open the verification link");
  });
});
