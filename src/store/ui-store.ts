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
  setShow3DUniverse: (show: boolean) => void;
}

export const useUIStore = create<FinverseUIState>((set) => ({
  sidebarCollapsed: false,
  mobileNavOpen: false,
  hideBalances: false,
  show3DUniverse: true,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
  toggleHideBalances: () => set((s) => ({ hideBalances: !s.hideBalances })),
  setShow3DUniverse: (show) => set({ show3DUniverse: show }),
}));
