import { z } from 'zod'
import { id, random, mac, same, digest, verify, seal, open, requireOk as ok } from './security.mjs'
import { audit } from './db.mjs'
import { normalizeJourney } from './lead-journey.mjs'
import { enqueueLeadOutbox } from './jobs.mjs'
import { academy, webhook } from './academy.mjs'
import { disconnectGa4, handleGa4OAuthCallback, queryGa4Analytics, startGa4OAuth } from './ga4.mjs'

const stage = z.enum(['new', 'contacted', 'qualified', 'closed'])

export const PUBLIC_SOURCES = [
  '/',
  '/advisory',
  '/advisory/cbam',
  '/advisory/brsr',
  '/advisory/ghg-accounting',
  '/advisory/carbon-projects',
  '/advisory/esg-training',
  '/advisory/esg',
  '/academy',
  '/academy/cbam',
  '/insights',
  '/insights/cbam-buyer-request',
  '/insights/scope-3-purchases-freight',
  '/insights/workforce-reporting',
  '/insights/brsr-evidence',
  '/news',
  '/faqs',
  '/contact',
  '/about',
  '/privacy',
]

const leadSchema = z.strictObject({
  name: z.string().trim().max(120).optional().default(''),
  email: z.email().max(180),
  phone: z.string().trim().max(40).optional().default(''),
  organisation: z.string().trim().max(125).optional().default(''),
  profession: z.string().trim().max(125).optional().default(''),
  journey: z.unknown().optional(),
  message: z.string().trim().max(800),
  category: z.enum(['advisory', 'general', 'academy']),
  source: z.enum(PUBLIC_SOURCES),
  topic: z.enum(['cbam', 'brsr', 'ghg', 'esg', 'general']),
  consent: z.literal(true),
  website: z.literal(''),
  request: z.uuid(),
})

const ACADEMY_KNOWN = new Set([
  'catalog',
  'draft',
  'review',
  'publish',
  'courses',
  'reserve',
  'checkout',
  'simulate',
  'lessons',
  'progress',
])

export async function handleApi(db, c, req, { clientIp = 'unknown', countryCode } = {}) {
  const k = c.keys
  const now = Date.now()
  const q = db.q
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  })

  const url = new URL(req.url)
  const rawPath = url.pathname
  const prefix = '/api/v1/'
  const fnPrefix = '/.netlify/functions/api/'
  let apiPath = ''
  if (rawPath.startsWith(prefix)) apiPath = rawPath.slice(prefix.length)
  else if (rawPath.startsWith(fnPrefix)) apiPath = rawPath.slice(fnPrefix.length)
  else ok(false, 404)

  if (
    ![
      'session',
      'webhook',
      'login',
      'logout',
      'lead',
      'event',
      'analytics',
      'analytics/connect/start',
      'analytics/oauth/callback',
      'analytics/disconnect',
      'list',
      'detail',
      'follow',
      'delete',
    ].includes(apiPath) &&
    !ACADEMY_KNOWN.has(apiPath)
  ) {
    ok(false, 404)
  }

  const limit = async (key, n) => {
    const bucket = mac(k.session, key + ':' + Math.floor(now / 600000))
    const [r] = await q(
      'insert into throttle values($1,1,$2) on conflict(bucket) do update set hits=throttle.hits+1 returning hits',
      [bucket, now + 600000],
    )
    ok(r.hits <= n, 429)
  }

  await limit('api' + clientIp, 600)

  let raw = ''
  if (req.method === 'POST') {
    const buf = await req.arrayBuffer()
    ok(buf.byteLength <= 65536, 413)
    raw = new TextDecoder().decode(buf)
  }

  if (apiPath === 'webhook') {
    ok(!c.prod && req.method === 'POST', 403)
    const data = await webhook(db, k.hook, raw, req.headers.get('x-signature'))
    return new Response(JSON.stringify(data), { status: 200, headers })
  }

  const isHttps = c.prod || url.protocol === 'https:'
  const cookieName = (isHttps ? '__Host-' : '') + 'kai'
  const cookieHeader = req.headers.get('cookie') || ''
  const value =
    cookieHeader
      .split('; ')
      .find((s) => s.startsWith(cookieName + '='))
      ?.slice(cookieName.length + 1) || ''
  const [token, sig] = value.split('.')
  const valid = Boolean(token && same(mac(k.session, token), sig || ''))
  const issue = (t, age) => {
    headers.append(
      'Set-Cookie',
      `${cookieName}=${t}.${mac(k.session, t)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${age}${isHttps ? '; Secure' : ''}`,
    )
  }
  const csrf = (t) => mac(k.session, 'csrf:' + t)

  // Public lead/event writes require signed CSRF, but never read an operator role.
  const [u] = valid && apiPath !== 'lead' && apiPath !== 'event'
    ? await q('select a.id,a.role from accounts a join sessions s on s.account=a.id where s.token=$1 and s.expires>$2 and a.enabled', [
        digest(token),
        now,
      ])
    : []

  if (apiPath === 'session' && req.method === 'GET') {
    const t = valid ? token : random()
    if (!valid) issue(t, 3600)
    return new Response(JSON.stringify({ csrf: csrf(t), role: u?.role }), { status: 200, headers })
  }

  // The normal admin cookie remains SameSite=Strict. Google returns via a cross-site
  // top-level GET, so a separate signed, short-lived Lax cookie is used only here.
  // It contains no general login token; the original admin session must still be live.
  const gaCookieName = (isHttps ? '__Host-' : '') + 'kai-ga4'
  const gaCookie = (value, age) =>
    headers.append('Set-Cookie', `${gaCookieName}=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${age}${isHttps ? '; Secure' : ''}`)
  if (apiPath === 'analytics/oauth/callback' && req.method === 'GET') {
    headers.set('Referrer-Policy', 'no-referrer')
    const binding = cookieHeader.split(/;\s*/).find((s) => s.startsWith(gaCookieName + '='))?.slice(gaCookieName.length + 1) || ''
    const [state, sessionDigest, signature, extra] = binding.split('.')
    const format = /^[A-Za-z0-9_-]{43}$/
    ok(!extra && format.test(state || '') && format.test(sessionDigest || '') && url.searchParams.get('state') === state &&
      same(mac(k.session, 'ga4-callback:' + state + ':' + sessionDigest), signature || ''), 401)
    const [operator] = await q('select a.id,a.role from accounts a join sessions s on s.account=a.id where s.token=$1 and s.expires>$2 and a.enabled', [sessionDigest, now])
    ok(operator?.role === 'admin', 401)
    gaCookie('', 0)
    const location = await handleGa4OAuthCallback(db, c, url, sessionDigest, operator.id)
    headers.set('Location', location)
    return new Response(null, { status: 302, headers })
  }

  if (apiPath === 'analytics' && req.method === 'GET') {
    ok(u, 401)
    ok(['admin', 'adviser'].includes(u.role), 403)
    const parsedRange = z.enum(['7d', '30d', '365d', 'ytd', 'custom']).parse(url.searchParams.get('range') ?? '7d')
    const startDate = url.searchParams.get('startDate') ?? undefined
    const endDate = url.searchParams.get('endDate') ?? undefined
    ok(['range', 'startDate', 'endDate'].every(key => url.searchParams.getAll(key).length <= 1), 400)
    const result = await queryGa4Analytics(db, c, parsedRange, { startDate, endDate })
    return new Response(JSON.stringify(result.payload), { status: result.httpStatus, headers })
  }

  const reqOrigin = req.headers.get('origin') || ''
  const allowedOrigin = c.origins.includes(reqOrigin) || reqOrigin === url.origin
  ok(req.method === 'POST' && allowedOrigin && valid && same(csrf(token), req.headers.get('x-csrf') || ''), 403)
  ok((req.headers.get('content-type') || '').split(';')[0].trim() === 'application/json', 415)

  const b = JSON.parse(raw)
  ok(b && typeof b === 'object' && !Array.isArray(b))

  const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers })

  if (apiPath === 'login') {
    await limit('login' + clientIp, 8)
    const a = z.strictObject({ login: z.string().regex(/^[a-z0-9_-]{3,48}$/), password: z.string().min(15).max(128), operator: z.boolean().optional().default(false) }).parse(b)
    await limit('account' + a.login, 8)
    const [r] = await q('select * from accounts where login=$1 and enabled', [a.login])
    ok(await verify(a.password, r?.passhash), 401)
    if (a.operator) ok(['admin', 'adviser'].includes(r.role), 401)
    const t = random()
    await db.tx(async (sql) => {
      await sql('delete from sessions where token=$1', [digest(token)])
      await sql('insert into sessions values($1,$2,$3)', [digest(t), r.id, now + 1800000])
      await audit(sql, r.id, 'login', r.id)
    })
    issue(t, 1800)
    return json({ csrf: csrf(t), role: r.role })
  }

  if (apiPath === 'lead') {
    await limit('lead' + clientIp, 15)
    const a = leadSchema.parse(b)
    if (a.source === '/contact') {
      ok(a.name.length >= 2 && a.name.length <= 90 && a.message.length > 0)
    } else {
      ok(a.category === 'academy' && a.topic !== 'general' && ['/', '/academy', '/academy/cbam'].includes(a.source))
      ok(a.name.length > 0)
      a.phone = a.phone.replace(/[() .\-]/g, '').replace(/\s/g, '')
      ok(/^\+?[0-9]{7,15}$/.test(a.phone))
    }
    const uid = id()
    const dedup = digest(a.request)
    // Validate and seal outside the database transaction to shorten its critical section.
    const sealed = seal(
      {
          name: a.name, email: a.email, phone: a.phone, organisation: a.organisation, message: a.message,
          ...(a.profession ? { profession: a.profession } : {}),
          ...(() => {
            const journey = normalizeJourney(a.journey, now, countryCode, PUBLIC_SOURCES, a.source)
            return journey ? { journey } : {}
          })(),
        },
        uid,
      k.fields[k.active],
    )
    const res = await db.tx(async (sql) => {
      const inserted = await sql(
        'insert into leads(id,created,category,topic,source,consent,kid,sealed,dedup) values($1,$2,$3,$4,$5,$6,$7,$8,$9) on conflict(dedup) do nothing returning id',
        [uid, now, a.category, a.topic, a.source, a.source === '/contact' ? 'enquiry-v1' : 'updates-v2', k.active, sealed, dedup],
      )
      if (inserted.length) {
        await enqueueLeadOutbox(sql, uid, now)
        await audit(sql, 'visitor', 'consented', uid)
        return { saved: true, deduplicated: false, ref: uid.slice(0, 8) }
      }
      const [existing] = await sql('select id from leads where dedup=$1', [dedup])
      return { saved: true, deduplicated: true, ref: existing ? existing.id.slice(0, 8) : uid.slice(0, 8) }
    })
    return json(res)
  }

  if (apiPath === 'event') {
    const a = z.strictObject({ event: z.enum(['interest', 'contact']), consent: z.literal(true) }).parse(b)
    await q(
      'insert into events(day,event) values($1,$2) on conflict(day,event) do update set total=events.total+1',
      [new Date().toISOString().slice(0, 10), a.event],
    )
    return json({})
  }

  if (
    !['logout', 'analytics', 'analytics/connect/start', 'analytics/disconnect', 'list', 'detail', 'follow', 'delete'].includes(apiPath) &&
    !ACADEMY_KNOWN.has(apiPath)
  ) {
    ok(false, 404)
  }

  ok(u, 401)
  if (apiPath === 'logout') {
    await q('delete from sessions where token=$1', [digest(token)])
    issue('', 0)
    return json({})
  }

  if (apiPath === 'analytics/connect/start') {
    ok(u.role === 'admin', 403)
    const sessionDigest = digest(token)
    const result = await startGa4OAuth(db, c, sessionDigest, u.id)
    const state = new URL(result.authUrl).searchParams.get('state')
    gaCookie(state + '.' + sessionDigest + '.' + mac(k.session, 'ga4-callback:' + state + ':' + sessionDigest), 600)
    return json(result)
  }

  if (apiPath === 'analytics/disconnect') {
    ok(u.role === 'admin', 403)
    return json(await disconnectGa4(db, c, u.id))
  }

  if (apiPath === 'analytics') {
    ok(['admin', 'adviser'].includes(u.role), 403)
    const f = z.strictObject({
      range: z.enum(['7d', '30d', '365d', 'ytd', 'custom']).default('7d'),
      startDate: z.string().max(10).optional(),
      endDate: z.string().max(10).optional(),
    }).parse(b)
    const result = await queryGa4Analytics(db, c, f.range, { startDate: f.startDate, endDate: f.endDate })
    return json(result.payload, result.httpStatus)
  }

  if (['list', 'detail', 'follow', 'delete'].includes(apiPath)) {
    ok(['admin', 'adviser'].includes(u.role), 403)
    if (apiPath === 'list') {
      const f = z
        .strictObject({
          category: z.enum(['', 'general', 'academy', 'advisory']),
          stage: stage.or(z.literal('')),
          topic: z.enum(['', 'general', 'cbam', 'ghg', 'brsr', 'esg']),
          offset: z.int().nonnegative(),
          reveal: z.boolean().optional().default(false),
        })
        .parse(b)
      const page = await db.tx(async (sql) => {
        const raw = await sql(
          "select id,created,category,topic,source,stage" + (f.reveal ? ",kid,sealed" : "") + " from leads where ($1='' or category=$1) and ($2='' or stage=$2) and ($3='' or topic=$3) order by created desc,id limit 50 offset $4",
          [f.category, f.stage, f.topic, f.offset],
        )
        const details = {}
        if (f.reveal) {
          for (const row of raw) {
            await audit(sql, u.id, 'detail', row.id)
            details[row.id] = open(row.sealed, row.id, k.fields[row.kid])
          }
        }
        return { rows: raw.map(({kid, sealed, ...metadata}) => metadata), ...(f.reveal ? { details } : {}) }
      })
      return json({
        total: (await q('select count(*) as n from leads'))[0].n,
        filteredTotal: (await q("select count(*) as n from leads where ($1='' or category=$1) and ($2='' or stage=$2) and ($3='' or topic=$3)", [f.category, f.stage, f.topic]))[0].n,
        summary: {
          breakdown: await q("select 'stage' as dimension,stage as label,count(*) as n from leads group by stage union all select 'category',category,count(*) from leads group by category union all select 'topic',topic,count(*) from leads group by topic union all select 'source',source,count(*) from leads group by source"),
          daily: await q("select floor(created / 86400000.0)::bigint as day,count(*) as n from leads where created >= $1 group by day order by day", [Math.floor(Date.now() / 86400000 - 29) * 86400000]),
        },
        ...page,
        jobs:
          u.role === 'admin'
            ? await q('select kind,recipient_slot,state,count(*) as n from outbox group by kind,recipient_slot,state order by kind,recipient_slot,state')
            : [],
        events: await q('select * from events order by day desc limit 30'),
      })
    }
    const uid = z.uuid().parse(b.id)
    const result = await db.tx(async (sql) => {
      const [l] = await sql('select * from leads where id=$1 for update', [uid])
      ok(l, 404)
      await audit(sql, u.id, apiPath, uid)
      if (apiPath === 'detail') return open(l.sealed, l.id, k.fields[l.kid])
      if (apiPath === 'delete') {
        ok(u.role === 'admin', 403)
        await sql('delete from mail_dispatches where subject=$1', [uid])
        await sql('delete from outbox where subject=$1', [uid])
        await sql('delete from leads where id=$1', [uid])
      } else {
        await sql('update leads set stage=$1 where id=$2', [stage.parse(b.stage), uid])
      }
      return {}
    })
    return json(result)
  }

  return json(await academy(db, c, u, apiPath, b))
}
