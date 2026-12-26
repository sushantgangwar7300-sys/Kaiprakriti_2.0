import { settings, safeErrorCode } from '../lib/security.mjs'
import { database } from '../lib/db.mjs'
import { processBatch, transport } from '../lib/jobs.mjs'

export default async function handler(_req, context) {
  try {
    const c = settings(process.env, context)
    // Fail closed in Deploy Previews before touching the DB so preview DB can stay asleep
    if (!c.mailApproved) {
      return
    }
    const db = await database(c)
    const mail = await transport(c)
    const result = await processBatch(db, 'mail', mail, {
      maxJobs: 10,
      rateLimitPerMin: 60,
      timeoutMs: 10000,
      timeBudgetMs: 24000,
    })
    console.log('Outbox sparse retry tick', JSON.stringify(result))
  } catch (err) {
    console.error('Outbox worker failed', safeErrorCode(err))
  }
}

// Sparse retry schedule (every 2 hours) so Netlify Free PostgreSQL can sleep after 5 minutes of inactivity.
// Normal deliveries run on-demand inside /api/v1/lead while the DB is already awake.
export const config = {
  schedule: '0 */2 * * *',
}
