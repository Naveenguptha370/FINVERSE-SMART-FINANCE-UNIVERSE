# Security Guide

- **Password hashing**: `bcryptjs` with 12 rounds.
- **Sessions**: DB-backed `Session` records in SQLite with SHA-256 hashed opaque tokens and HS256-signed HttpOnly, `SameSite=Lax`, `Secure` (in prod) cookies.
- **Ownership enforcement**: Every API query filters explicitly by `userId: user.id` from the verified session.
- **CSRF defense**: Origin/Host header check on state-changing API routes (`enforceSameOrigin`).
- **Rate limiting**: Sliding-window limiter on auth routes (`enforceRateLimit`).
- **Input validation**: Strict Zod schemas on all request bodies.
- **Headers**: CSP, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, and `Permissions-Policy`.
- **CSV export safety**: Formula-injection escaping (`CWE-1236`) in `escapeCsvCell`.
- **Sensitive data**: Raw bank credentials and full card numbers are never requested or stored.
- **AI safety**: Strictly read-only, grounded in authorized user data, never fabricates values, never guarantees returns, and never executes transactions.
