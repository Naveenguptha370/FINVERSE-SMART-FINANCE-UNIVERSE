# Deployment Guide (Vercel + Managed MySQL)

1. Provision a **managed MySQL 8.0+** database (e.g., PlanetScale, AWS RDS MySQL, Railway MySQL, or DigitalOcean Managed MySQL).
2. Configure environment variables in Vercel:
   - `DATABASE_URL` (`mysql://...` or `mysqls://...`)
   - `SESSION_SECRET` (random 32+ byte hex string)
   - `NEXT_PUBLIC_APP_URL` (your production HTTPS domain)
3. Run production Prisma migrations before traffic shift:
   ```bash
   npx prisma migrate deploy
   ```
4. Deploy via Vercel (`vercel.json` is preconfigured to run `prisma generate && next build`).
5. Monitor database health via `GET /api/health`.
