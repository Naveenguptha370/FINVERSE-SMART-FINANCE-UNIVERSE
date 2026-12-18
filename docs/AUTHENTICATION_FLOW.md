# FINVERSE Authentication & Session Flow

## 1. Registration (`POST /api/auth/register`)

1. Validates request origin (`enforceSameOrigin`) and applies sliding-window rate limiting (`auth:register`, 15 requests / 60s).
2. Validates `name`, `email`, `password` (8+ chars with uppercase, lowercase, and digit), and `baseCurrency` via `registerSchema`.
3. Checks for existing email (`409 EMAIL_EXISTS`).
4. Hashes password using `bcryptjs` (12 rounds) and generates an opaque 32-byte email verification token stored as a SHA-256 hash (`emailVerifyToken`).
5. Inside `prisma.$transaction`, creates the `User`, initializes `UserPreference`, seeds `DEFAULT_CATEGORIES`, and creates a welcome `Notification`.
6. Issues a DB-backed `Session` + HS256 JWT stored in the `finverse_session` HttpOnly cookie.

## 2. Login (`POST /api/auth/login`)

1. Enforces `enforceSameOrigin` and `auth:login` rate limit (20 requests / 60s).
2. Looks up user by lowercased email and verifies `passwordHash` with `verifyPassword`.
3. Records `AUTH_LOGIN_FAILED` on password mismatch or `AUTH_LOGIN` on success via `logAudit`.
4. Creates a new `Session` row and sets `finverse_session` (`httpOnly: true`, `sameSite: "lax"`, `secure` in production).

## 3. Route & API Protection

- **Edge/Middleware (`src/middleware.ts`):** Checks for the `finverse_session` cookie on protected prefixes (`/dashboard`, `/accounts`, `/transactions`, `/budgets`, `/goals`, `/investments`, `/debts`, `/analytics`, `/reports`, `/insights`, `/notifications`, `/settings`, `/onboarding`) and redirects unauthenticated visitors to `/login?redirect=<pathname>`.
- **Server Auth (`src/lib/auth.ts`):** `getCurrentUser()` and `requireUser()` verify the HS256 JWT signature (`jose`), confirm the `Session` record exists in Prisma, verify `session.userId === payload.uid`, and reject expired sessions (`401 UNAUTHORIZED`).

## 4. Password Reset & Email Verification

- **`POST /api/auth/forgot-password`:** Generates a 1-hour `passwordResetToken` (stored hashed) and returns a generic `200` message regardless of whether the email exists.
- **`POST /api/auth/reset-password`:** Validates token + expiry, hashes the new password, clears reset tokens, revokes **all** active `Session` records for the user inside `prisma.$transaction`, and logs `AUTH_PASSWORD_RESET`.
- **`POST /api/auth/verify-email`:** Matches SHA-256 hashed verification token against `emailVerifyToken` + `emailVerifyExpiry` and marks `emailVerified: true`.
