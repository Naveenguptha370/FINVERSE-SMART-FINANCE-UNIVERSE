# FINVERSE Routing & Client State Guide

## 1. App Router Route Groups (`src/app/`)

- **Public & Auth Routes:**
  - `/` — Landing page (`HomePage`) checking `getCurrentUser()` for contextual CTA buttons
  - `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`
- **Authenticated Workspace (`src/app/(app)/`):**
  - Wrapped by `AppLayout` (`src/app/(app)/layout.tsx`), which validates the server session via `getCurrentUser()`, redirects unauthenticated visitors to `/login`, queries unread `Notification` count, and renders `AppShell`.
  - Pages: `/dashboard`, `/accounts`, `/transactions`, `/budgets`, `/goals`, `/investments`, `/debts`, `/analytics`, `/reports`, `/insights`, `/notifications`, `/settings`, `/settings/profile`, `/settings/security`.
  - `/onboarding` — Post-registration workspace setup wizard.

## 2. Edge Middleware (`src/middleware.ts`)

- Matches `/dashboard/:path*`, `/accounts/:path*`, `/transactions/:path*`, `/budgets/:path*`, `/goals/:path*`, `/investments/:path*`, `/debts/:path*`, `/analytics/:path*`, `/reports/:path*`, `/insights/:path*`, `/notifications/:path*`, `/settings/:path*`, and `/onboarding/:path*`.
- When the `finverse_session` cookie is absent, redirects to `/login?redirect=<pathname>`.

## 3. Client State (`src/store/ui-store.ts`)

Zustand store `useUIStore` manages:

- `sidebarCollapsed` (`toggleSidebar`)
- `mobileNavOpen` (`setMobileNavOpen`)
- `hideBalances` (`toggleHideBalances`) — read by `MoneyText` to mask values as `••••••`
- `show3DUniverse` (`setShow3DUniverse`) — toggles `FinanceUniverse3D` on `/dashboard`
