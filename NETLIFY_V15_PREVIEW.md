# Kai Prakriti V15 — Netlify Database & Functions Preview Guide

## 1. Netlify Database (Official SDK & Automated Branching)
- **`@netlify/database`:** Installed in `package.json` `dependencies`. At runtime, `netlify/lib/db.mjs` resolves the branch-aware PostgreSQL connection string via `getConnectionString()` (falling back to `NETLIFY_DATABASE_URL` / `NETLIFY_DB_URL` / `DATABASE_URL`).
- **Automated Migrations (`netlify/database/migrations/`):**
  - `202612260001_v14_base.sql`
  - `202612260002_v15_outbox.sql`
  Netlify Database automatically provisions an isolated database branch for PR Deploy Previews and runs pending migrations from `netlify/database/migrations/` against that preview branch before the preview goes live—never touching the production database.

## 2. Required Netlify Function-Scoped Environment Variables (Deploy Preview Scope)
Set these in Netlify Site Settings -> Environment Variables scoped to **Functions** (and **Deploy Previews** context only; never prefix with `VITE_`, never commit values):
- `KAI_KEYS`: JSON keyring (`active`, `fields`, `backup`, `session`, `hook` — independent 32-byte base64url keys). Hosted runtime **fails closed** (`503` on `/health`, `500` on `/api/v1/*`) if missing.
- `NOTIFY_RECIPIENT_1`: First distinct synthetic/test notification recipient email (server-only)
- `NOTIFY_RECIPIENT_2`: Second distinct synthetic/test notification recipient email (server-only)
- `KAI_CONTEXT`: Optional Function-scoped contextual variable (`deploy-preview` in Deploy Previews, `production` in Production; defaults to `deploy-preview` when omitted in hosted runtime because Netlify's `CONTEXT` is build-time only)
- `MAIL_ENABLED`: Omit or set `disabled` in Deploy Previews (`mailApproved` is strictly `false` unless `context === 'production'` and `MAIL_ENABLED === 'approved'`)
- `SMTP_HOST`, `SMTP_PORT` (`465`), `SMTP_USER`, `SMTP_PASSWORD`: Production-only SMTP secrets (not needed in Deploy Preview since mail fails closed)
- `GA4_PROPERTY_ID`: `554638120` (server-only GA4 Property ID for `https://kaiprakriti.com`)
- `GA4_OAUTH_CLIENT_ID`: Server-only internal Web OAuth Client ID (read-only `https://www.googleapis.com/auth/analytics.readonly` scope)
- `GA4_OAUTH_CLIENT_SECRET`: Server-only internal Web OAuth Client Secret (authorized redirect URI: `https://kaiprakriti.com/api/v1/analytics/oauth/callback`; connecting operator must hold GA4 **Viewer** role on Property `554638120`)
- `GA4_PROPERTY_ID`: `554638120` (server-only GA4 Property ID for `https://kaiprakriti.com`)
- `GA4_SERVICE_ACCOUNT_JSON`: Server-only Google Cloud service account JSON granted **Viewer** (read-only `https://www.googleapis.com/auth/analytics.readonly`) access on GA4 Property `554638120` only
- `PG_POOL_MAX`: Optional bounded pool size per function instance (default `5`, capped `1..10`)

## 3. Cost-Aware Free-Tier Limits & Scheduling
- **Netlify Free DB Sleep:** Netlify Free PostgreSQL suspends after 5 minutes of inactivity.
- **On-Demand + Sparse Retry:** Normal lead notifications dispatch on-demand inside `POST /api/v1/lead` while the database is already awake (only when `mailApproved === true`). The scheduled fallback (`outbox-worker.mjs`) runs every 2 hours (`0 */2 * * *`) and exits immediately without opening a DB connection when `mailApproved === false`.

## 4. Rollback Path
- **Netlify Instant Rollback:** In Netlify Deploys for `kaiprakritinew`, click **Publish deploy** on the previous production build (`449dae8`).
- **Git Revert:** Revert the merge commit on `main` (`git revert <merge-sha>`); `202612260002_v15_outbox.sql` is strictly additive.
