# FINVERSE UI Component Catalog & Client State

## 1. Layout & Shell (`src/components/`)

- **`AppShell` (`app-shell.tsx`)**: Responsive workspace shell with collapsible desktop sidebar, mobile navigation drawer, theme switcher (`next-themes`), balance-masking toggle, unread notification counter badge, and sign-out action.
- **`Providers` (`providers.tsx`)**: Wraps the application with `ThemeProvider` (`attribute="class"`, `defaultTheme="dark"`, `enableSystem`) and `Toaster` from `sonner`.
- **`MoneyText` (`money-text.tsx`)**: Formats monetary amounts via `formatCurrency`, supports optional `signed` (`+`/`−`) prefix, and automatically masks balances as `••••••` when `useUIStore.hideBalances` is active.
- **`FinanceUniverse3D` (`finance-universe-3d.tsx`)**: Interactive Three.js / React Three Fiber 3D orbital visualization with automatic fallback card when WebGL is unavailable.

## 2. UI Primitives (`src/components/ui/`)

- **`Button` (`button.tsx`)**: CVA-powered button with `default`, `violet`, `destructive`, `outline`, `secondary`, `ghost`, `link` variants, `default`/`sm`/`lg`/`icon` sizes, and Radix `Slot` (`asChild`) support.
- **`Card` (`card.tsx`)**: Glassmorphism card primitives (`Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`).
- **`Badge`, `Progress`, `Skeleton`, `EmptyState` (`badge.tsx`)**: Semantic status badges (`default`, `cyan`, `violet`, `emerald`, `amber`, `rose`, `outline`), clamped `0..100` `Progress` bar with ARIA attributes, loading `Skeleton`, and empty-state placeholder.
- **`Input`, `Label`, `Textarea`, `SelectNative` (`input.tsx`)**: Forward-ref form inputs styled with Tailwind focus rings.
- **`Dialog` (`dialog.tsx`)**: Accessible modal wrapper built on `@radix-ui/react-dialog` (`Dialog`, `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogClose`).

## 3. Zustand Store (`src/store/ui-store.ts`)

`useUIStore` manages client-side UI state:

- `sidebarCollapsed` (`toggleSidebar`)
- `mobileNavOpen` (`setMobileNavOpen`)
- `hideBalances` (`toggleHideBalances`)
- `show3DUniverse` (`setShow3DUniverse`)
