import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { fresh, id, random, settings, parseRecipients } from '../lib/security.mjs'
import { database, createAccount, backup, restore, maintain } from '../lib/db.mjs'
import { handleApi, PUBLIC_SOURCES } from '../lib/api.mjs'
import healthHandler from '../functions/health.mjs'
import { run, processBatch, transport, createRateLimiter } from '../lib/jobs.mjs'
import { sign } from '../lib/academy.mjs'
import {
  clearGa4Cache,
  disconnectGa4,
  handleGa4OAuthCallback,
  queryGa4Analytics,
  resolveGa4Range,
  startGa4OAuth,
} from '../lib/ga4.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

// 1. Fail-closed checks for Netlify env (even when build-time CONTEXT/NETLIFY are absent at function runtime!)
assert.throws(() => settings({ NETLIFY: 'true', CONTEXT: 'production' }))
assert.throws(() => settings({ AWS_LAMBDA_FUNCTION_NAME: 'api', URL: 'https://deploy-preview-1--kaiprakritinew.netlify.app' }))
assert.throws(() => settings({ SITE_ID: 'site-123' }))
assert.throws(() =>
  parseRecipients({ NOTIFY_RECIPIENT_1: 'dup@example.invalid', NOTIFY_RECIPIENT_2: 'DUP@example.invalid' }, true),
)
assert.throws(() => parseRecipients({ NOTIFY_RECIPIENT_1: 'onlyone@example.invalid' }, true))

// Hosted runtime with KAI_KEYS & recipients but no CONTEXT env defaults to deploy-preview & fails mail closed
const hostedDefaultCfg = settings({
  AWS_LAMBDA_FUNCTION_NAME: 'api',
  URL: 'https://deploy-preview-1--kaiprakritinew.netlify.app',
  KAI_KEYS: JSON.stringify(fresh()),
  NOTIFY_RECIPIENT_1: 'ops-1@example.invalid',
  NOTIFY_RECIPIENT_2: 'ops-2@example.invalid',
  MAIL_ENABLED: 'approved',
})
assert.equal(hostedDefaultCfg.isHosted, true)
assert.equal(hostedDefaultCfg.context, 'deploy-preview')
assert.equal(hostedDefaultCfg.mailApproved, false, 'MAIL_ENABLED must fail closed in hosted non-production runtime')
assert.equal(await transport(hostedDefaultCfg), null, 'Preview transport must be null')

// Verify /health returns 503 when hosted runtime lacks KAI_KEYS
const savedLambda = process.env.AWS_LAMBDA_FUNCTION_NAME
const savedKeys = process.env.KAI_KEYS
process.env.AWS_LAMBDA_FUNCTION_NAME = 'health'
delete process.env.KAI_KEYS
const healthFail = await healthHandler(new Request('https://deploy-preview-1--kaiprakritinew.netlify.app/health'), {})
assert.equal(healthFail.status, 503)
if (savedLambda === undefined) delete process.env.AWS_LAMBDA_FUNCTION_NAME
else process.env.AWS_LAMBDA_FUNCTION_NAME = savedLambda
if (savedKeys !== undefined) process.env.KAI_KEYS = savedKeys

// Verify official Netlify Database migration files exist
assert(fs.existsSync(path.join(ROOT, 'netlify/database/migrations/202612260001_v14_base.sql')))
assert(fs.existsSync(path.join(ROOT, 'netlify/database/migrations/202612260002_v15_outbox.sql')))

// Verify personal Gmail address is completely absent from source and built dist/ frontend bundle
const forbiddenFragment = ['sushantgangwar', '7300'].join('')
const scanFiles = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) scanFiles(full)
    else if (/\.(ts|tsx|js|mjs|css|html)$/i.test(entry.name)) {
      const content = fs.readFileSync(full, 'utf8').toLowerCase()
      assert(!content.includes(forbiddenFragment), `Forbidden personal email reference found in ${full}`)
    }
  }
}
scanFiles(path.join(ROOT, 'src'))
scanFiles(path.join(ROOT, 'netlify'))
assert(!fs.readFileSync(path.join(ROOT, 'server.ts'), 'utf8').toLowerCase().includes(forbiddenFragment))
const adminDashSrc = fs.readFileSync(path.join(ROOT, 'src/pages/AdminDashboardPage.tsx'), 'utf8')
assert(!adminDashSrc.includes('MOCK_ANALYTICS'), 'AdminDashboardPage must not use fabricated MOCK_ANALYTICS')
assert(!adminDashSrc.includes('G-KP82910XZ'), 'AdminDashboardPage must not contain fake GA4 stream ID')
const appSrc = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf8')
const pageviewSrc = fs.readFileSync(path.join(ROOT, 'src/services/ga4Pageview.ts'), 'utf8')
assert(appSrc.includes('trackPublicPage(pathname, title)'), 'App.tsx must use the guarded pageview service')
assert(pageviewSrc.includes('!PATHS.has(pathname)'), 'Pageview service must permit only explicit public paths')
assert(!pageviewSrc.includes("'/admin'") && !pageviewSrc.includes("'/admin-login'"), 'GA4 pageview allowlist must exclude admin routes')
if (fs.existsSync(path.join(ROOT, 'dist'))) {
  scanFiles(path.join(ROOT, 'dist'))
}

// 2. Verify exact generated deep-link rewrites without a wildcard swallowing API 404s.
const toml = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8')
assert(!toml.includes('from = "/*"'), 'Must not use wildcard /* -> /index.html that swallows API 404s')
assert(!toml.includes('to = "/.netlify/functions/api"'), 'Functions v2 config.path handles /api/v1/*')
const rewritePath = path.join(ROOT, 'dist', '_redirects')
assert(fs.existsSync(rewritePath), 'Run npm run build: route-specific _redirects must exist')
const rewriteRows = fs.readFileSync(rewritePath, 'utf8').split('\n').filter(line => line.trim() && !line.startsWith('#')).map(line => line.trim().split(/\s+/))
assert(rewriteRows.every(([from]) => !from.includes('*') && !from.startsWith('/api/') && from !== '/health' && from !== '/ready'), 'No wildcard or API function may be routed to an HTML page')
for (const r of PUBLIC_SOURCES.filter(p => p !== '/').concat(['/admin', '/admin-login'])) {
  const found = rewriteRows.find(([from, target, status]) => from === r && target === '/_kp-seo/' + r.slice(1).replaceAll('/', '-') + '.html' && status === '200')
  assert(found, 'Missing exact SEO deep-link rewrite for ' + r)
  assert(fs.existsSync(path.join(ROOT, 'dist', found[1].slice(1))), 'Rewrite target must exist for ' + r)
}
assert(toml.includes('for = "/api/*"') && toml.includes('for = "/admin*"') && toml.includes('X-Robots-Tag = "noindex, nofollow"'), 'Private/API noindex header must remain configured')

// 2b. Regression test: Hosted HTTPS Deploy Preview session + CSRF + __Host-kai Secure cookie + lead submission
const httpsOrigin = 'https://deploy-preview-1--kaiprakritinew.netlify.app'
const hostedPreviewCfg = settings({
  AWS_LAMBDA_FUNCTION_NAME: 'api',
  URL: httpsOrigin,
  KAI_KEYS: JSON.stringify(fresh()),
  NOTIFY_RECIPIENT_1: 'ops-1@example.invalid',
  NOTIFY_RECIPIENT_2: 'ops-2@example.invalid',
})
const hostedDb = await database(hostedPreviewCfg, { memory: true })
try {
  const sessReq = new Request(`${httpsOrigin}/api/v1/session`, { method: 'GET' })
  const sessRes = await handleApi(hostedDb, hostedPreviewCfg, sessReq, { clientIp: '203.0.113.10' })
  assert.equal(sessRes.status, 200)
  const sc = sessRes.headers.get('set-cookie') || ''
  assert(sc.startsWith('__Host-kai='), 'HTTPS Deploy Preview must issue __Host-kai cookie')
  assert(sc.includes('HttpOnly') && sc.includes('SameSite=Strict') && sc.includes('Secure'))
  const { csrf: hostedCsrf } = await sessRes.json()
  const hostedCookie = sc.split(';')[0]
  const leadPayload = {
    name: 'Hosted Regression',
    email: 'hosted@example.invalid',
    phone: '',
    organisation: 'Preview Org',
    message: 'Testing HTTPS preview session',
    category: 'advisory',
    source: '/contact',
    topic: 'general',
    consent: true,
    website: '',
    request: id(),
  }
  const leadRes = await handleApi(
    hostedDb,
    hostedPreviewCfg,
    new Request(`${httpsOrigin}/api/v1/lead`, {
      method: 'POST',
      headers: {
        cookie: hostedCookie,
        origin: httpsOrigin,
        'x-csrf': hostedCsrf,
        'content-type': 'application/json',
      },
      body: JSON.stringify(leadPayload),
    }),
    { clientIp: '203.0.113.10' },
  )
  assert.equal(leadRes.status, 200)
  assert.equal((await leadRes.json()).saved, true)
} finally {
  await hostedDb.close()
}

// 3. Isolated in-memory PostgreSQL (PGlite) end-to-end API, 2-recipient outbox, retry/dedup & security tests
const c = settings({
  NODE_ENV: 'development',
  KAI_KEYS: JSON.stringify(fresh()),
  PUBLIC_ORIGIN: 'http://127.0.0.1:4194',
  NOTIFY_RECIPIENT_1: 'notify-a@example.invalid',
  NOTIFY_RECIPIENT_2: 'notify-b@example.invalid',
})
const db = await database(c, { memory: true })
const origin = 'http://127.0.0.1:4194'

let cookie = ''
let csrf = ''
async function call(apiPath, data, expectedStatus = 200, extraHeaders = {}) {
  const req = new Request(`${origin}/api/v1/${apiPath}`, {
    method: data ? 'POST' : 'GET',
    headers: {
      cookie,
      origin,
      'x-csrf': csrf,
      'content-type': 'application/json',
      ...extraHeaders,
    },
    body: data ? JSON.stringify(data) : undefined,
  })
  const res = await handleApi(db, c, req, { clientIp: '127.0.0.1' }).catch((err) => {
    const status = err?.status || 400
    return new Response(JSON.stringify({ error: 'refused' }), { status })
  })
  assert.equal(res.status, expectedStatus, `${apiPath} expected ${expectedStatus} got ${res.status}`)
  const setCookie = res.headers.get('set-cookie')
  if (setCookie) cookie = setCookie.split(';')[0]
  if (!res.ok) return null
  const json = await res.json()
  if (json.csrf) csrf = json.csrf
  return json
}

try {
  assert.equal(PUBLIC_SOURCES.length, 20)
  await call('session')
  await call('unknown-endpoint', {}, 404)

  const contact = {
    name: 'Synthetic Contact',
    email: 'contact@example.invalid',
    phone: '',
    organisation: 'Synthetic Corp',
    message: 'BRSR Core scoping request',
    category: 'advisory',
    source: '/contact',
    topic: 'general',
    consent: true,
    website: '',
    request: id(),
  }

  await call('list', {}, 401)
  await call('lead', contact, 403, { origin: 'https://evil.example.invalid' })
  await call('lead', contact, 403, { 'x-csrf': 'bad' })
  await call('lead', { ...contact, consent: false }, 400)
  await call('lead', { ...contact, website: 'bot-trap' }, 400)

  const saved1 = await call('lead', contact)
  assert.equal(saved1.saved, true)
  assert.equal(saved1.deduplicated, false)
  const savedDup = await call('lead', contact)
  assert.equal(savedDup.saved, true)
  assert.equal(savedDup.deduplicated, true)
  assert.equal(savedDup.ref, saved1.ref)

  const leads = await db.q('select * from leads')
  assert.equal(leads.length, 1)
  assert(!JSON.stringify(leads).includes(contact.email), 'Plaintext email must never be stored in leads')

  // Atomic 2-recipient outbox jobs
  const jobs = await db.q("select * from outbox where subject=$1 and kind='mail' order by recipient_slot", [leads[0].id])
  assert.equal(jobs.length, 2)
  assert.deepEqual(
    jobs.map((j) => j.recipient_slot),
    ['recipient_1', 'recipient_2'],
  )

  const sent = { recipient_1: 0, recipient_2: 0 }
  assert.equal(await run(db, 'mail', async (j) => { sent[j.recipientSlot]++ }), 'sent')
  assert.equal(
    await run(db, 'mail', async (j) => {
      if (j.recipientSlot === 'recipient_2') throw Object.assign(new Error('transient'), { code: 'SMTP_TEMP' })
    }),
    'pending',
  )
  assert.equal(await run(db, 'mail', async (j) => { sent[j.recipientSlot]++ }, Date.now() + 150000), 'sent')
  assert.deepEqual(sent, { recipient_1: 1, recipient_2: 1 })

  // Retry after dispatch must deduplicate without sending duplicate email
  await db.q("update outbox set state='pending', due=0 where subject=$1 and recipient_slot='recipient_1'", [leads[0].id])
  assert.equal(await run(db, 'mail', async (j) => { sent[j.recipientSlot]++ }, Date.now() + 200000), 'deduped')
  assert.equal(sent.recipient_1, 1)

  // Course interest with phone + timeout + batch rate limit
  const course = {
    name: 'Synthetic Learner',
    email: 'learner@example.invalid',
    phone: '+91 90000 00001',
    organisation: 'Sustainability Lead',
    message: 'CBAM query',
    category: 'academy',
    source: '/academy/cbam',
    topic: 'cbam',
    consent: true,
    website: '',
    request: id(),
  }
  const savedCourse = await call('lead', course)
  assert.equal(savedCourse.saved, true)
  const batchRes = await processBatch(db, 'mail', async () => {}, { maxJobs: 10, rateLimitPerMin: 10, timeoutMs: 500 })
  assert.equal(batchRes.processed, 2)

  // Timeout & rate limiter
  const allow = createRateLimiter(1)
  assert.equal(allow(1000), true)
  assert.equal(allow(1001), false)

  // Admin + GA4 OAuth PKCE + Razorpay/course extensibility + key rotation + backup/restore
  await call('analytics?range=7d', null, 401)
  await call('analytics/connect/start', {}, 401)
  await call('analytics/oauth/callback?code=x&state=y', null, 401)
  const pass = random()
  for (const login of ['admin', 'student']) await createAccount(db, login, pass, login)
  await call('login', { login: 'admin', password: random() }, 401)
  await call('login', { login: 'admin', password: pass })
  await call('analytics?range=90d', null, 400)
  const uncfg = await call('analytics?range=7d', null, 200)
  assert.equal(uncfg.status, 'unconfigured')
  assert.equal(uncfg.propertyId, '554638120')
  assert.equal(uncfg.measurementId, 'G-KKZN6CKBR3')

  // Synthetic OAuth PKCE start, session/state binding, replay prevention, encrypted refresh token & mocked GA4 reports
  clearGa4Cache()
  const [adminRow] = await db.q("select id from accounts where login='admin'")
  const gaCfg = {
    ...c,
    prod: true,
    env: {
      GA4_OAUTH_CLIENT_ID: 'synthetic-client-id.apps.googleusercontent.invalid',
      GA4_OAUTH_CLIENT_SECRET: 'synthetic-client-secret',
      GA4_PROPERTY_ID: '554638120',
    },
  }
  const discRes = await queryGa4Analytics(db, gaCfg, '7d')
  assert.equal(discRes.payload.status, 'disconnected')

  const sessDigest = 'synthetic-session-digest'
  const { authUrl } = await startGa4OAuth(db, gaCfg, sessDigest, adminRow.id)
  const parsedAuth = new URL(authUrl)
  assert.equal(parsedAuth.origin, 'https://accounts.google.com')
  assert.equal(parsedAuth.searchParams.get('redirect_uri'), 'https://kaiprakriti.com/api/v1/analytics/oauth/callback')
  assert.equal(parsedAuth.searchParams.get('scope'), 'https://www.googleapis.com/auth/analytics.readonly')
  assert.equal(parsedAuth.searchParams.get('access_type'), 'offline')
  assert.equal(parsedAuth.searchParams.get('prompt'), 'consent')
  assert.equal(parsedAuth.searchParams.get('code_challenge_method'), 'S256')
  const oauthState = parsedAuth.searchParams.get('state')

  assert.equal(
    await handleGa4OAuthCallback(
      db,
      gaCfg,
      new URL(`https://kaiprakriti.com/api/v1/analytics/oauth/callback?code=auth-code-1&state=${oauthState}`),
      'wrong-session-digest',
      adminRow.id,
    ),
    '/admin?ga4=invalid_state',
  )

  let gaCalls = 0
  const historicalRequests = []
  let tokenExchangeBody = ''
  const syntheticRefresh = 'synthetic-refresh-token-value'
  const mockFetch = async (targetUrl, init) => {
    gaCalls++
    const u = String(targetUrl)
    if (u.includes('oauth2.googleapis.com/token')) {
      tokenExchangeBody = init.body
      return new Response(
        JSON.stringify({
          access_token: 'mock-access-tok',
          refresh_token: syntheticRefresh,
          expires_in: 3600,
          scope: 'https://www.googleapis.com/auth/analytics.readonly',
        }),
        { status: 200 },
      )
    }
    if (u.includes('oauth2.googleapis.com/revoke')) {
      return new Response('', { status: 200 })
    }
    const body = JSON.parse(init.body)
    if (u.includes(':runRealtimeReport')) {
      if (body.dimensions?.[0]?.name === 'minutesAgo') {
        return new Response(JSON.stringify({ rows: [{ dimensionValues: [{ value: '02' }], metricValues: [{ value: '3' }, { value: '5' }] }] }), { status: 200 })
      }
      if (!body.dimensions) {
        return new Response(
          JSON.stringify({ rows: [{ metricValues: [{ value: '9' }, { value: '25' }] }] }),
          { status: 200 },
        )
      }
      return new Response(
        JSON.stringify({
          rows: [
            { dimensionValues: [{ value: 'India' }], metricValues: [{ value: '4' }, { value: '12' }] },
            { dimensionValues: [{ value: 'Germany' }], metricValues: [{ value: '3' }, { value: '8' }] },
          ],
        }),
        { status: 200 },
      )
    }
    historicalRequests.push(body)
    if (body.dimensions?.[0]?.name === 'date') {
      assert(/^\d{4}-\d{2}-\d{2}$/.test(body.dateRanges[0].startDate))
      assert(/^\d{4}-\d{2}-\d{2}$/.test(body.dateRanges[0].endDate))
      assert.equal(body.limit, 366)
      return new Response(JSON.stringify({ metadata: { timeZone: 'Asia/Kolkata' }, rows: [{ dimensionValues: [{ value: '20231114' }], metricValues: [{ value: '4' }, { value: '5' }, { value: '8' }] }] }), { status: 200 })
    }
    if (body.dimensions?.[0]?.name === 'country') {
      assert.deepEqual(body.metrics.map(m => m.name), ['totalUsers', 'screenPageViews'])
      assert.equal(body.orderBys[0].metric.metricName, 'totalUsers')
      assert.equal(body.orderBys[0].desc, true)
      return new Response(JSON.stringify({ metadata: { subjectToThresholding: true }, rowCount: 3, rows: [
        { dimensionValues: [{ value: 'India' }], metricValues: [{ value: '25' }, { value: '80' }] },
        { dimensionValues: [{ value: 'Germany' }], metricValues: [{ value: '11' }, { value: '18' }] },
        { dimensionValues: [{ value: '(not set)' }], metricValues: [{ value: '2' }, { value: '4' }] },
      ] }), { status: 200 })
    }
    const dimension = body.dimensions?.[0]?.name
    if (['deviceCategory', 'sessionSourceMedium', 'landingPage', 'eventName', 'operatingSystem'].includes(dimension)) {
      return new Response(JSON.stringify({
        dimensionHeaders: [{ name: dimension }],
        metricHeaders: body.metrics.map(m => ({ name: m.name })),
        rows: [{ dimensionValues: [{ value: 'sample' }], metricValues: body.metrics.map(m => ({ value: m.name === 'engagementRate' ? '0.5' : '3' })) }],
        rowCount: 1,
      }), { status: 200 })
    }
    if (body.dimensions?.[0]?.name === 'pagePath') {
      return new Response(
        JSON.stringify({ rows: [{ dimensionValues: [{ value: '/advisory/cbam' }], metricValues: [{ value: '42' }, { value: '20' }] }] }),
        { status: 200 },
      )
    }
    if (body.dimensions?.[0]?.name === 'sessionDefaultChannelGroup') {
      return new Response(
        JSON.stringify({ rows: [{ dimensionValues: [{ value: 'Organic Search' }], metricValues: [{ value: '30' }, { value: '18' }] }] }),
        { status: 200 },
      )
    }
    return new Response(
      JSON.stringify({
        rows: [{ metricValues: [{ value: '50' }, { value: '65' }, { value: '140' }, { value: '3900' }, { value: '0.72' }] }],
      }),
      { status: 200 },
    )
  }

  // Real browser cross-site callback sends only the short-lived Lax binding,
  // not the normal Strict __Host-kai login cookie.
  const oaOrigin = 'https://kaiprakriti.com'
  const oaStart = await handleApi(db, gaCfg, new Request(oaOrigin + '/api/v1/analytics/connect/start', {
    method: 'POST', headers: { cookie: cookie.replace(/^kai=/, '__Host-kai='), origin: oaOrigin,
      'x-csrf': csrf, 'content-type': 'application/json' }, body: '{}',
  }))
  assert.equal(oaStart.status, 200)
  const oaSetCookie = oaStart.headers.get('set-cookie')
  assert(oaSetCookie.startsWith('__Host-kai-ga4='))
  assert(oaSetCookie.includes('HttpOnly; SameSite=Lax; Path=/; Max-Age=600; Secure'))
  const oaBinding = oaSetCookie.split(';')[0]
  const oaState = new URL((await oaStart.json()).authUrl).searchParams.get('state')
  const oaCallback = oaOrigin + '/api/v1/analytics/oauth/callback?code=mock-code&state=' + oaState
  await assert.rejects(() => handleApi(db, gaCfg, new Request(oaCallback)), { status: 401 })
  await assert.rejects(() => handleApi(db, gaCfg, new Request(oaCallback, { headers: { cookie: oaBinding + 'tampered' } })), { status: 401 })
  const originalFetch = globalThis.fetch
  try {
    globalThis.fetch = mockFetch
    const oaResult = await handleApi(db, gaCfg, new Request(oaCallback, { headers: { cookie: oaBinding } }))
    assert.equal(oaResult.status, 302)
    assert.equal(oaResult.headers.get('location'), '/admin?ga4=connected')
    assert(oaResult.headers.get('set-cookie').includes('Max-Age=0'))
    const replayResult = await handleApi(db, gaCfg, new Request(oaCallback, { headers: { cookie: oaBinding } }))
    assert.equal(replayResult.headers.get('location'), '/admin?ga4=invalid_state')
    await assert.rejects(() => handleApi(db, gaCfg, new Request(oaOrigin + '/api/v1/analytics?range=7d', { headers: { cookie: oaBinding } })), { status: 401 })
  } finally {
    globalThis.fetch = originalFetch
  }
  const cbOk = await handleGa4OAuthCallback(
    db,
    gaCfg,
    new URL(`https://kaiprakriti.com/api/v1/analytics/oauth/callback?code=auth-code-1&state=${oauthState}`),
    sessDigest,
    adminRow.id,
    { fetchImpl: mockFetch },
  )
  assert.equal(cbOk, '/admin?ga4=connected')
  assert(tokenExchangeBody.includes('code_verifier='), 'PKCE code_verifier must be sent to token endpoint')
  const connRows = await db.q('select * from ga4_connections')
  assert.equal(connRows.length, 1)
  assert(!JSON.stringify(connRows).includes(syntheticRefresh), 'Refresh token must be encrypted at rest')

  assert.equal(
    await handleGa4OAuthCallback(
      db,
      gaCfg,
      new URL(`https://kaiprakriti.com/api/v1/analytics/oauth/callback?code=auth-code-1&state=${oauthState}`),
      sessDigest,
      adminRow.id,
      { fetchImpl: mockFetch },
    ),
    '/admin?ga4=invalid_state',
  )

  const t0 = 1_700_000_000_000
  assert.deepEqual(resolveGa4Range('7d', {}, t0), {
    startDate: '2023-11-09', endDate: '2023-11-15', days: 7, timeZone: 'Asia/Kolkata',
    dateLabel: 'Last 7 days (2023-11-09 to 2023-11-15)',
  })
  assert.equal(resolveGa4Range('365d', {}, t0).days, 365)
  assert.equal(resolveGa4Range('ytd', {}, t0).startDate, '2023-01-01')
  const utcNewYear = Date.parse('2023-12-31T19:00:00Z')
  assert.equal(resolveGa4Range('ytd', {}, utcNewYear).startDate, '2024-01-01')
  assert.equal(resolveGa4Range('ytd', {}, utcNewYear).days, 1)
  const leapYearEnd = Date.parse('2024-12-31T14:00:00Z')
  assert.equal(resolveGa4Range('ytd', {}, leapYearEnd).days, 366)
  assert.equal(resolveGa4Range('custom', { startDate: '2024-01-01', endDate: '2024-12-31' }, leapYearEnd).days, 366)
  for (const [startDate, endDate] of [
    ['2023-02-29', '2023-03-01'], ['2023-11-15', '2023-11-14'], ['2023-11-15', '2023-11-16'],
    ['2022-11-14', '2023-11-15'], ['2023-1-01', '2023-02-01'], [undefined, '2023-11-15'],
  ]) assert.throws(() => resolveGa4Range('custom', { startDate, endDate }, t0), { status: 400 })
  assert.throws(() => resolveGa4Range('7d', { startDate: '2023-01-01' }, t0), { status: 400 })
  historicalRequests.length = 0
  const okGa = await queryGa4Analytics(db, gaCfg, '7d', { fetchImpl: mockFetch, now: t0 })
  assert.equal(okGa.httpStatus, 200)
  assert.equal(okGa.payload.status, 'ok')
  assert.equal(okGa.payload.isEmpty, false)
  assert.equal(okGa.payload.realtime.activeUsers, 9, 'Must use undimensioned realtime total, not sum of countries')
  assert.equal(okGa.payload.aggregate.totalUsers, 50)
  assert.equal(okGa.payload.aggregate.avgEngagementSeconds, 60)
  assert.equal(okGa.payload.realtime.minutes.length, 30)
  assert.equal(okGa.payload.realtime.minutes.find(x => x.minutesAgo === 2).screenPageViews, 5)
  assert.equal(okGa.payload.aggregate.daily.points.length, 7)
  assert.equal(okGa.payload.aggregate.daily.points.find(x => x.date === '2023-11-14').screenPageViews, 8)
  const historical = okGa.payload.aggregate.historicalCountries
  assert.equal(historical.subjectToThresholding, true)
  assert.deepEqual(historical.rows.map(r => [r.country, r.totalUsers, r.screenPageViews]), [['India', 25, 80], ['Germany', 11, 18], ['(not set)', 2, 4]])
  assert.equal(okGa.payload.realtime.countries[0].activeUsers, 4, 'Separate realtime country metric unchanged')
  assert.equal(historicalRequests.length, 10)
  assert(historicalRequests.every(body => body.dateRanges[0].startDate === '2023-11-09' && body.dateRanges[0].endDate === '2023-11-15'))
  assert.equal(okGa.payload.aggregate.business.devices.status, 'ok')
  assert.equal(okGa.payload.aggregate.business.events.status, 'ok')
  const callsAfterFirst = gaCalls
  await queryGa4Analytics(db, gaCfg, '7d', { fetchImpl: mockFetch, now: t0 + 30_000 })
  assert.equal(gaCalls, callsAfterFirst)
  await queryGa4Analytics(db, gaCfg, '7d', { fetchImpl: mockFetch, now: t0 + 90_000 })
  assert.equal(gaCalls, callsAfterFirst + 3)

  historicalRequests.length = 0
  const customOpts = { fetchImpl: mockFetch, now: t0 + 90_000, startDate: '2023-11-01', endDate: '2023-11-04' }
  const customGa = await queryGa4Analytics(db, gaCfg, 'custom', customOpts)
  assert.equal(customGa.payload.dateRange.days, 4)
  assert.equal(customGa.payload.aggregate.daily.points.length, 4)
  assert.equal(historicalRequests.length, 10)
  assert(historicalRequests.every(body => body.dateRanges[0].startDate === '2023-11-01' && body.dateRanges[0].endDate === '2023-11-04'))
  const customCalls = gaCalls
  await queryGa4Analytics(db, gaCfg, 'custom', customOpts)
  assert.equal(gaCalls, customCalls, 'Same resolved dates hit cache')
  await queryGa4Analytics(db, gaCfg, 'custom', { ...customOpts, startDate: '2023-10-01' })
  assert.equal(gaCalls, customCalls + 10, 'Different custom dates are not served another range')
  const countryFailureFetch = async (u, init) => {
    if (String(u).includes(':runReport') && JSON.parse(init.body).dimensions?.[0]?.name === 'country') return new Response('optional failure', { status: 500 })
    return mockFetch(u, init)
  }
  clearGa4Cache()
  const partial = await queryGa4Analytics(db, gaCfg, '365d', { fetchImpl: countryFailureFetch, now: t0 })
  assert.equal(partial.httpStatus, 200)
  assert.equal(partial.payload.aggregate.historicalCountries, null)
  assert.equal(partial.payload.aggregate.totalUsers, 50)
  assert.equal(partial.payload.aggregate.daily.points.length, 365)

  clearGa4Cache()
  const emptyFetch = async (u) =>
    String(u).includes('oauth2.googleapis.com')
      ? new Response(JSON.stringify({ access_token: 'mock-tok', expires_in: 3600 }), { status: 200 })
      : new Response(JSON.stringify({ rows: [] }), { status: 200 })
  const emptyGa = await queryGa4Analytics(db, gaCfg, '30d', { fetchImpl: emptyFetch, now: t0 })
  assert.equal(emptyGa.httpStatus, 200)
  assert.equal(emptyGa.payload.isEmpty, true)
  assert.equal(emptyGa.payload.aggregate.totalUsers, 0)
  assert.deepEqual(emptyGa.payload.aggregate.historicalCountries.rows, [])

  clearGa4Cache()
  const errFetch = async (u) =>
    String(u).includes('oauth2.googleapis.com')
      ? new Response(JSON.stringify({ access_token: 'mock-tok', expires_in: 3600 }), { status: 200 })
      : new Response('upstream err', { status: 500 })
  const errGa = await queryGa4Analytics(db, gaCfg, '7d', { fetchImpl: errFetch, now: t0 })
  assert.equal(errGa.httpStatus, 502)
  assert.equal(errGa.payload.status, 'upstream_error')

  await disconnectGa4(db, gaCfg, adminRow.id, { fetchImpl: mockFetch })
  assert.equal((await queryGa4Analytics(db, gaCfg, '7d')).payload.status, 'disconnected')
  const listRes = await call('list', { category: '', topic: '', stage: '', offset: 0 })
  assert.equal(Number(listRes.total), 2)
  assert.equal(Number(listRes.filteredTotal), 2)
  assert.equal(listRes.details, undefined)
  assert.equal(listRes.summary.breakdown.filter(x => x.dimension === 'stage').reduce((n,x) => n + Number(x.n), 0), 2)
  assert(!JSON.stringify(listRes).includes(contact.email), 'ordinary list does not reveal contact data')
  const revealed = await call('list', { category: '', topic: '', stage: '', offset: 0, reveal: true })
  assert.equal(revealed.details[leads[0].id].email, contact.email)
  assert(!('sealed' in revealed.rows[0]) && !('kid' in revealed.rows[0]), 'ciphertext and key IDs not exposed')
  const filtered = await call('list', { category: 'academy', topic: '', stage: '', offset: 0 })
  assert.equal(Number(filtered.filteredTotal), 1)
  assert.equal(Number(filtered.total), 2)
  assert.equal(filtered.rows.length, 1)
  assert.equal((await call('detail', { id: leads[0].id })).email, contact.email)

  const draftCourse = { id: 'cbam-v15', title: 'CBAM Course', modules: [{ title: 'Mod 1', lessons: [{ id: 'l1', title: 'Lesson 1', file: 'l1.pdf' }] }] }
  await call('draft', draftCourse)
  await call('review', { id: 'cbam-v15', revision: 1 })
  await call('publish', { id: 'cbam-v15', revision: 1 })
  await call('logout', {})
  await call('session')
  await call('login', { login: 'student', password: pass, operator: true }, 401)
  await call('login', { login: 'student', password: pass })
  await call('analytics?range=7d', null, 403)
  await call('analytics/connect/start', {}, 403)
  const ord = await call('reserve', { course: 'cbam-v15' })
  const att = await call('checkout', { order: ord.id, request: id() })
  const evt = { event: id(), attempt: att.id, state: 'paid', time: Date.now() }
  await call('webhook', evt, 200, { 'x-signature': sign(c.keys.hook, evt).signature })
  assert((await call('progress', { order: ord.id, lesson: 'l1' })).complete)

  c.keys.active = 'k2'
  c.keys.fields.k2 = random()
  await maintain(db, c.keys, 30)
  const box = await backup(db, c.keys)
  const copy = await database(c, { memory: true })
  try {
    await restore(copy, c.keys, box)
    assert.equal((await copy.q('select kid from leads'))[0].kid, 'k2')
  } finally {
    await copy.close()
  }

  // Rate limit 429 check (5 previous lead hits + 10 = 15, 16th hits 429)
  for (let i = 0; i < 10; i++) await call('lead', { ...contact, request: id() })
  await call('lead', { ...contact, request: id() }, 429)

  console.log('Netlify V15 preview-tests passed (security, 2-recipient outbox, retry/dedup, fail-closed preview, academy, backup/restore, rate limit)')
} finally {
  await db.close()
}
