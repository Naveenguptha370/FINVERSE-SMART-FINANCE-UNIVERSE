# FINVERSE REST API Reference

All endpoints except `/api/health` and `/api/auth/*` require an authenticated HttpOnly session cookie (`finverse_session`). All queries are strictly scoped to `session.user.id`.

| Endpoint | Methods | Purpose |
|---|---|---|
| `/api/health` | GET | Verify live MySQL connectivity |
| `/api/auth/register` | POST | Register user, create default categories & session |
| `/api/auth/login` | POST | Verify credentials & create DB-backed session |
| `/api/auth/logout` | POST | Destroy session & clear cookie |
| `/api/auth/me` | GET | Return authenticated user profile |
| `/api/auth/forgot-password` | POST | Generate password reset token |
| `/api/auth/reset-password` | POST | Reset password & revoke all existing sessions |
| `/api/auth/verify-email` | POST | Verify email address via token |
| `/api/onboarding` | POST | Save initial currency, account, and goal |
| `/api/dashboard` | GET | Aggregated KPIs, 6M cashflow, bills, goals, portfolio |
| `/api/accounts` | GET, POST | List or create accounts |
| `/api/accounts/[id]` | PATCH, DELETE | Update or delete owned account |
| `/api/categories` | GET, POST | List or create transaction categories |
| `/api/transactions` | GET, POST | Filter/search ledger & create atomic transactions/transfers |
| `/api/transactions/[id]` | DELETE | Delete transaction & atomically reverse balance |
| `/api/recurring` | GET, POST | List or create recurring bills/income |
| `/api/budgets` | GET, POST | Get monthly budget utilization or upsert budget |
| `/api/goals` | GET, POST | List goals with monthly pace or create goal |
| `/api/goals/[id]/contributions` | POST | Atomic contribution & milestone notifications |
| `/api/investments` | GET, POST | Portfolio summary, allocation & add holding |
| `/api/investments/[id]/transactions` | POST | Record buy/sell/dividend/fee |
| `/api/debts` | GET, POST | Debts summary, weighted APR, strategy comparison & amortization |
| `/api/debts/[id]/payments` | POST | Atomic debt payment with principal/interest split |
| `/api/analytics` | GET | Multi-period cash flow, net worth, category breakdown |
| `/api/reports/export` | GET | Formula-safe CSV export (`transactions`, `accounts`, `investments`) |
| `/api/insights` | GET, POST | Grounded AI insights & read-only Q&A |
| `/api/notifications` | GET, PATCH | List notifications or mark all read |
| `/api/notifications/[id]` | PATCH, DELETE | Mark read or delete notification |
| `/api/settings` | GET, PATCH, DELETE | Profile, preferences, password, sessions, delete account |

## Standard Error Codes

- `BAD_REQUEST` / `INVALID_JSON` (`400`): Invalid request payload or malformed JSON body.
- `VALIDATION_ERROR` (`400`): Zod schema validation failure with structured `issues`.
- `UNAUTHORIZED` (`401`): Missing, invalid, or expired session cookie.
- `CSRF_REJECTED` (`403`): Origin/Host mismatch on state-changing request.
- `NOT_FOUND` (`404`): Owned record not found.
- `CONFLICT` (`409`): Unique constraint violation.
- `RATE_LIMITED` (`429`): Rate-limit threshold exceeded.
- `DATABASE_UNAVAILABLE` (`503`): Database connectivity failure.
