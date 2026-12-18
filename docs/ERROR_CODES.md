# FINVERSE Error Codes & Audit Events Reference

## Standard Error Response Format

All API routes delegate exception formatting to `handleApiError` in `src/lib/errors.ts`.

```json
{
  "error": "Human-readable error message",
  "code": "ERROR_CODE"
}
```

For Zod schema validation failures (`400 VALIDATION_ERROR`), an `issues` array is also included:

```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "issues": [
    {
      "path": "transferAccountId",
      "message": "Destination account is required for transfers"
    }
  ]
}
```

## HTTP Status & Error Code Matrix

| HTTP Status | Code                              | Source                                     | Meaning                                                                       |
| ----------- | --------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| `400`       | `BAD_REQUEST`                     | `AppError` default                         | Malformed or invalid request parameters                                       |
| `400`       | `VALIDATION_ERROR`                | `ZodError`                                 | Request payload failed Zod schema validation                                  |
| `400`       | `INVALID_TOKEN`                   | Auth / reset / verify routes               | Token is missing, invalid, or expired                                         |
| `400`       | `INVALID_PASSWORD`                | `PATCH /api/settings`                      | Current password verification failed                                          |
| `400`       | `INVALID_SECTION`                 | `PATCH /api/settings`                      | Unknown settings `section` discriminator                                      |
| `401`       | `UNAUTHORIZED`                    | `requireUser()`                            | Missing, expired, or tampered `finverse_session` cookie                       |
| `401`       | `INVALID_CREDENTIALS`             | `POST /api/auth/login`                     | Email not found or password hash mismatch                                     |
| `403`       | `CSRF_REJECTED`                   | `enforceSameOrigin()`                      | Cross-origin mutation or invalid `Origin` header                              |
| `404`       | `NOT_FOUND` / `ACCOUNT_NOT_FOUND` | Route ownership checks / Prisma `P2025`    | Record does not exist or is not owned by the user                             |
| `409`       | `CONFLICT` / `EMAIL_EXISTS`       | Prisma `P2002` / `POST /api/auth/register` | Unique constraint conflict (e.g. duplicate email)                             |
| `429`       | `RATE_LIMITED`                    | `enforceRateLimit()`                       | Sliding-window limit exceeded for client IP                                   |
| `503`       | `DATABASE_UNAVAILABLE`            | `PrismaClientInitializationError`          | Database connection/configuration error (check `DATABASE_URL` or schema push) |
| `500`       | `INTERNAL_ERROR`                  | Fallback in `handleApiError`               | Unexpected unhandled server error                                             |

## Rate Limiting Buckets

In-memory sliding-window buckets (`src/lib/rate-limit.ts`) are keyed by `<bucketName>:<clientIp>` (resolved from `x-forwarded-for`, `x-real-ip`, or `"unknown"`):

- `auth:login` — 20 requests / 60s
- `auth:register` — 15 requests / 60s
- `auth:forgot` — 10 requests / 60s
- `auth:reset` — 10 requests / 60s

## Audit Log Events (`AuditLog`)

Security-sensitive actions are recorded via `logAudit` (`src/lib/audit.ts`) without blocking primary transactions if logging fails. Logged `ipAddress` values are capped at 64 characters and `userAgent` strings at 500 characters.

| Action                | Entity    | Trigger                                                                |
| --------------------- | --------- | ---------------------------------------------------------------------- |
| `AUTH_REGISTER`       | `User`    | Successful user registration                                           |
| `AUTH_LOGIN`          | `User`    | Successful credential sign-in                                          |
| `AUTH_LOGIN_FAILED`   | `User`    | Failed password attempt for an existing account                        |
| `AUTH_LOGOUT`         | `Session` | Explicit session logout                                                |
| `AUTH_PASSWORD_RESET` | `User`    | Password reset completed and existing sessions revoked                 |
| `PROFILE_UPDATE`      | `User`    | Profile fields (`name`, `baseCurrency`, `monthlyIncomeTarget`) updated |
| `PASSWORD_CHANGE`     | `User`    | Authenticated password change completed                                |
