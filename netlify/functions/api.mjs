import { ZodError } from 'zod'
import { settings, safeErrorCode } from '../lib/security.mjs'
import { database } from '../lib/db.mjs'
import { handleApi } from '../lib/api.mjs'
import { deferOutboxWork, processBatch, transport } from '../lib/jobs.mjs'

export default async function handler(req, context) {
  try {
    const c = settings(process.env, context)
    const db = await database(c)
    const clientIp =
      context?.ip ||
      req.headers.get('x-nf-client-connection-ip') ||
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      'unknown'
    const res = await handleApi(db, c, req, { clientIp, countryCode: context?.geo?.country?.code })

    // Cost-aware on-demand mail dispatch while DB is already awake for lead creation.
    // Fails closed in Deploy Previews (c.mailApproved === false).
    if (req.method === 'POST' && new URL(req.url).pathname.endsWith('/lead') && res.status === 200 && c.mailApproved) {
      // The response is already backed by committed lead + outbox rows. Netlify's
      // waitUntil keeps fast dispatch running after returning the response; the
      // scheduled worker still retries any pending/expired jobs if interrupted.
      await deferOutboxWork(context, async () => {
        const mail = await transport(c)
        await processBatch(db, 'mail', mail, { maxJobs: 4, rateLimitPerMin: 60, timeoutMs: 8000, timeBudgetMs: 20000 })
      }, workerErr => console.error('On-demand outbox dispatch deferred', safeErrorCode(workerErr)))
    }

    return res
  } catch (err) {
    const status = err?.status || (err instanceof ZodError || err instanceof SyntaxError ? 400 : 500)
    if (status === 500) console.error('API failure', safeErrorCode(err))
    return new Response(JSON.stringify({ error: status === 404 ? 'Not Found' : 'Request declined' }), {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }
}

export const config = {
  path: '/api/v1/*',
}
