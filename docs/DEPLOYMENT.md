# Deployment Guide (Vercel + SQLite)

1. Configure durable storage for the SQLite database file. The deployment platform must preserve the file across restarts and support writes; ephemeral serverless filesystems are not suitable for persistent production data.
2. Configure environment variables in Vercel:
   - `DATABASE_URL` (for example, `file:./dev.db` on a persistent filesystem)
   - `SESSION_SECRET` (random 32+ byte hex string)
   - `NEXT_PUBLIC_APP_URL` (your production HTTPS domain)
3. Apply the Prisma schema before directing traffic:
   ```bash
   npx prisma db push
   ```
4. Deploy via Vercel (`vercel.json` is preconfigured to run `prisma generate && next build`).
5. Monitor database health via `GET /api/health`.
