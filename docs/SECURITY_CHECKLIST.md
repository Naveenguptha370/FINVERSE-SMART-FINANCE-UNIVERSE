# FINVERSE Security Hardening & Verification Checklist

## 1. HTTP Response Headers (`next.config.ts`)

- `Strict-Transport-Security`: `max-age=63072000; includeSubDomains; preload`
- `X-Frame-Options`: `DENY` (and `frame-ancestors 'none'` in CSP)
- `X-Content-Type-Options`: `nosniff`
- `Referrer-Policy`: `strict-origin-when-cross-origin`
- `Permissions-Policy`: `camera=(), microphone=(), geolocation=()`
- `Content-Security-Policy`: Restricts `default-src`, `img-src`, `font-src`, `connect-src`, `base-uri`, and `form-action` to `'self'`; `poweredByHeader: false`.

## 2. Authentication & Session Controls (`src/lib/auth.ts`)

- Passwords hashed with `bcryptjs` (`BCRYPT_ROUNDS = 12`).
- Session cookies (`finverse_session`) are `httpOnly`, `sameSite: "lax"`, and `secure` in production.
- JWTs are HS256-signed (`jose`) and cross-checked against DB-backed `Session` rows (`expiresAt` + `userId`).
- Production startup rejects missing or short (`< 32` chars) `SESSION_SECRET`.
- Password resets revoke all active `Session` records for the user.

## 3. Request Guards & Domain Validation

- **CSRF defense-in-depth:** `enforceSameOrigin(request)` compares `Origin` host against `Host` on state-changing routes.
- **Rate limiting:** `enforceRateLimit` protects `/api/auth/login`, `/api/auth/register`, `/api/auth/forgot-password`, and `/api/auth/reset-password`.
- **Ownership scoping:** All account, transaction, budget, goal, investment, debt, recurring, and notification queries filter by `userId: user.id`.
- **Input & CSV safety:** All payloads parsed with Zod schemas (`src/lib/validation.ts`); CSV exports neutralize spreadsheet formulas (`CWE-1236`) via `escapeCsvCell`.
