# FINVERSE Test Coverage & Mocking Guide

## Test Layout

- `tests/unit/*.test.ts` — Core domain utilities (`money`, `insights`, `validation`, `auth`, `rate-limit`, `errors`, `env-audit`, `utils-categories`, `ui-store-and-schemas`, `middleware`).
- `tests/unit/api/*.test.ts` — Route handler tests mocking `@/lib/prisma`, `@/lib/auth`, and `@/lib/audit` with `vi.hoisted(...)` and `// @vitest-environment node`.
- `tests/unit/components/*.test.tsx` — Shared UI primitive tests (`Button`, `Badge`, `Card`, `Input`, `Dialog`, `MoneyText`, `Providers`, `FinanceUniverse3D`).
- `tests/unit/pages/*.test.tsx` — App Router page and layout tests mocking `next/navigation`, `next/link`, `next-themes`, `recharts`, and `globalThis.fetch`.
- `tests/unit/security/*.test.ts` — Cross-route CSRF, unauthenticated 401 enforcement, session DB checks, validation boundaries, and CWE-1236 CSV injection matrices.
- `tests/unit/interactions/*.test.tsx` — Modal dialog and form submission workflows.
- `tests/integration/*.test.ts` — Database integration tests gated on `TEST_DATABASE_URL`.
- `tests/e2e/*.spec.ts` — Playwright end-to-end browser specs.

## Mocking Conventions

1. Always declare Vitest mock functions inside `vi.hoisted(...)` before `vi.mock(...)` calls so hoisted factories never hit temporal dead zone `ReferenceError`s.
2. Add `// @vitest-environment node` for server route and `jose` JWT tests so `Uint8Array` and Web Crypto APIs execute in the Node realm instead of `jsdom`.
3. Render React 19 UI components with `createRoot` + `act` from `react` so component tests run with zero extra peer dependencies under `npm ci --legacy-peer-deps`.
