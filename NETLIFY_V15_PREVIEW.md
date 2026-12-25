# Kai Prakriti V15 — Netlify Production Integration Preview Guide

## 1. Required Netlify Function-Scoped Environment Variables (Names Only)
Set these in Netlify Site Settings -> Environment Variables (scoped to **Functions**; never prefix with `VITE_`, never commit values):
- `KAI_KEYS`: JSON keyring (`active`, `fields`, `backup`, `session`, `hook` — independent 32-byte base64url keys)
- `NETLIFY_DATABASE_URL` (or `DATABASE_URL`): Managed PostgreSQL connection string (automatically branched for Deploy Previews by Netlify Database)
- `NOTIFY_RECIPIENT_1`: First distinct notification recipient email (server-only)
- `NOTIFY_RECIPIENT_2`: Second distinct notification recipient email (server-only)
- `SMTP_HOST`: Verified SMTP server hostname
- `SMTP_PORT`: `465` (TLS)
- `SMTP_USER`: SMTP authentication username
- `SMTP_PASSWORD`: SMTP authentication password/secret
- `MAIL_ENABLED`: Leave unset or `disabled` in Deploy Previews (code fails closed whenever `CONTEXT !== 'production'`); set to `approved` in Production scope only after preview sign-off
- `PG_POOL_MAX`: Optional bounded pool size per function instance (default `5`, capped `1..10`)

## 2. Cost-Aware Free-Tier Limits & Scheduling
- **Netlify Free DB Sleep:** Netlify Free PostgreSQL suspends after 5 minutes of inactivity.
- **On-Demand + Sparse Retry:** Normal lead notifications are dispatched on-demand inside `POST /api/v1/lead` while the database is already awake (`CONTEXT === 'production'` and `MAIL_ENABLED === 'approved'`). The scheduled fallback (`outbox-worker.mjs`) runs sparsely every 2 hours (`0 */2 * * *`, ~360 invocations/month) and exits immediately without querying the DB when `mailApproved` is `false`, preventing unnecessary DB wakeups and credit exhaustion.
- **Netlify Free Credits:** Keep scheduled retries sparse, avoid synthetic load tests against Netlify, and monitor Function invocation & DB compute hours in the Netlify dashboard.

## 3. Deploy-Preview Steps (Do Not Run Until Reviewed)
1. Push branch `preview/v15-netlify` to GitHub (opens an isolated Netlify **Deploy Preview**, never touching `main` or production).
2. Netlify Database automatically provisions/targets the isolated preview DB branch; run `node netlify/migrations/migrate.mjs` against that isolated preview `NETLIFY_DATABASE_URL` only.
3. Verify `GET /health` (`200`), `GET /ready` (`200`, `db: "ready"`), deep-link refresh on all 18 public routes (`200`), `GET /api/v1/does-not-exist` (`404` JSON), both public forms (Thank You card renders only after persistence, 2 outbox jobs queued, zero real emails sent in preview), and `/admin` PostgreSQL Vault + Firebase leads side by side.

## 4. Rollback Path
- **Netlify Instant Rollback:** In Netlify Deploys for `kaiprakritinew`, click **Publish deploy** on the previous production build (`449dae8`).
- **Git Revert:** Revert the merge commit on `main` (`git revert <merge-sha>`) and redeploy; `002_v15.sql` is strictly additive (`ADD COLUMN IF NOT EXISTS` + `CREATE TABLE IF NOT EXISTS mail_dispatches`), so existing V14 queries remain compatible.
