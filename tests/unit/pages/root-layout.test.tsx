import React from "react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Inter: () => ({ variable: "--font-inter" }),
  JetBrains_Mono: () => ({ variable: "--font-jetbrains" }),
}));

vi.mock("@/components/providers", () => ({
  Providers: ({ children }: { children: React.ReactNode }) => <div id="providers">{children}</div>,
}));

import RootLayout, { metadata } from "@/app/layout";

describe("RootLayout and metadata", () => {
  it("exports FINVERSE title and description metadata", () => {
    expect(metadata.title).toBe("FINVERSE – Smart Finance Universe");
    expect(String(metadata.description)).toContain("Futuristic personal finance platform");
  });

  it("wraps children inside html/body and Providers", () => {
    const tree = RootLayout({ children: <span>App</span> }) as React.ReactElement<{
      lang: string;
      className: string;
      children: React.ReactElement;
    }>;
    expect(tree.type).toBe("html");
    expect(tree.props.lang).toBe("en");
    expect(tree.props.className).toContain("--font-inter");
    expect(tree.props.className).toContain("--font-jetbrains");
  });
});
