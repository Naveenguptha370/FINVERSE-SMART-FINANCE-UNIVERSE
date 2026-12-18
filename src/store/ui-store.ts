"use client";

import { create } from "zustand";

interface FinverseUIState {
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  hideBalances: boolean;
  show3DUniverse: boolean;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  toggleHideBalances: () => void;
  setHideBalances: (hidden: boolean) => void;
  setShow3DUniverse: (show: boolean) => void;
  resetUiPreferences: () => void;
}

export const useUIStore = create<FinverseUIState>((set) => ({
  sidebarCollapsed: false,
  mobileNavOpen: false,
  hideBalances: false,
  show3DUniverse: true,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
  toggleHideBalances: () => set((s) => ({ hideBalances: !s.hideBalances })),
  setHideBalances: (hidden) => set({ hideBalances: hidden }),
  setShow3DUniverse: (show) => set({ show3DUniverse: show }),
  resetUiPreferences: () =>
    set({
      sidebarCollapsed: false,
      mobileNavOpen: false,
      hideBalances: false,
      show3DUniverse: true,
    }),
}));
