import { settings, safeErrorCode } from '../lib/security.mjs'
import { database, healthCheck } from '../lib/db.mjs'

export default async function handler(req, context) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    return new Response(null, { status: 405 })
  }
  try {
    const c = settings(process.env, context)
    const db = await database(c)
    await healthCheck(db, 2000)
    return new Response(req.method === 'HEAD' ? null : JSON.stringify({ ok: true, db: 'ready' }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    })
  } catch (err) {
    console.error('Readiness check failed', safeErrorCode(err))
    return new Response(req.method === 'HEAD' ? null : JSON.stringify({ ok: false, db: 'unavailable' }), {
      status: 503,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex, nofollow',
      },
    })
  }
}

export const config = {
  path: '/ready',
}
