import { settings } from '../lib/security.mjs'

export default async function handler(req) {
  if (!['GET', 'HEAD'].includes(req.method)) {
    return new Response(null, { status: 405 })
  }
  const c = settings(process.env)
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
}

export const config = {
  path: '/health',
}
