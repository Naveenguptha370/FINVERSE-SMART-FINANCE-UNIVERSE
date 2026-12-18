import React, { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@react-three/fiber", () => ({
  Canvas: () => <div data-testid="r3f-canvas" />,
  useFrame: vi.fn(),
}));

vi.mock("@react-three/drei", () => ({
  Float: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  OrbitControls: () => null,
  Sphere: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  Torus: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
  Stars: () => null,
}));

import { FinanceUniverse3D } from "@/components/finance-universe-3d";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe("FinanceUniverse3D component", () => {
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

  it("renders graceful fallback with net worth label when WebGL is unavailable", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);

    await act(async () => {
      root.render(<FinanceUniverse3D netWorthLabel="$42,500.00" />);
    });

    expect(container.textContent).toContain("3D WebGL unavailable on this device");
    expect(container.textContent).toContain("$42,500.00");
  });

  it("renders interactive 3D canvas and legend when WebGL context exists", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      {} as unknown as WebGLRenderingContext
    );

    await act(async () => {
      root.render(<FinanceUniverse3D netWorthLabel="$42,500.00" />);
    });

    expect(container.querySelector('[data-testid="r3f-canvas"]')).toBeTruthy();
    expect(container.textContent).toContain("Interactive 3D Finance Universe");
    expect(container.textContent).toContain("$42,500.00");
  });
});
