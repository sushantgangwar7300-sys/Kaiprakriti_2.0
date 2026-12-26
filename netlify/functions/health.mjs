import { settings, safeErrorCode } from '../lib/security.mjs'

export default async function handler(req, context) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    return new Response(null, { status: 405 })
  }
  try {
    const c = settings(process.env, context)
    return new Response(
      req.method === 'HEAD'
        ? null
        : JSON.stringify({
            ok: true,
            service: 'kai-prakriti-v15',
            context: c.context,
            mailActive: c.mailApproved,
          }),
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'private, no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      },
    )
  } catch (err) {
    console.error('Health check failed closed', safeErrorCode(err))
    return new Response(
      req.method === 'HEAD'
        ? null
        : JSON.stringify({
            ok: false,
            service: 'kai-prakriti-v15',
            error: 'Configuration incomplete',
          }),
      {
        status: 503,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'private, no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      },
    )
  }
}

export const config = {
  path: '/health',
}
