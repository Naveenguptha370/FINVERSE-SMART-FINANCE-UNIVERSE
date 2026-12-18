import { beforeEach, describe, expect, it } from "vitest";
import { useUIStore } from "@/store/ui-store";

describe("FINVERSE Zustand UI store", () => {
  beforeEach(() => {
    useUIStore.getState().resetUiPreferences();
  });

  it("toggles sidebar, mobile drawer, privacy mask, and 3D universe flag", () => {
    const store = useUIStore.getState();
    expect(store.sidebarCollapsed).toBe(false);
    expect(store.hideBalances).toBe(false);
    expect(store.show3DUniverse).toBe(true);

    store.toggleSidebar();
    store.setMobileNavOpen(true);
    store.toggleHideBalances();
    store.setShow3DUniverse(false);

    const updated = useUIStore.getState();
    expect(updated.sidebarCollapsed).toBe(true);
    expect(updated.mobileNavOpen).toBe(true);
    expect(updated.hideBalances).toBe(true);
    expect(updated.show3DUniverse).toBe(false);
  });

  it("supports explicit setHideBalances and resetUiPreferences", () => {
    useUIStore.getState().setHideBalances(true);
    expect(useUIStore.getState().hideBalances).toBe(true);

    useUIStore.getState().resetUiPreferences();
    expect(useUIStore.getState().hideBalances).toBe(false);
    expect(useUIStore.getState().show3DUniverse).toBe(true);
  });
});
