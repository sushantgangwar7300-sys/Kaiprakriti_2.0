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
if (fs.existsSync(path.join(ROOT, 'dist'))) {
  scanFiles(path.join(ROOT, 'dist'))
}

// 2. Verify netlify.toml deep-link rewrites cover all 18 public routes without catch-all /* or broken /api/v1/* rewrite
const toml = fs.readFileSync(path.join(ROOT, 'netlify.toml'), 'utf8')
assert(!toml.includes('from = "/*"'), 'Must not use wildcard /* -> /index.html that swallows API 404s')
assert(!toml.includes('to = "/.netlify/functions/api"'), 'Must not rewrite /api/v1/* to /.netlify/functions/api without path; Functions v2 config.path handles /api/v1/*')
for (const r of ['/advisory', '/advisory/*', '/academy', '/academy/cbam', '/insights', '/insights/*', '/news', '/faqs', '/contact']) {
  assert(toml.includes(`from = "${r}"`), `Missing netlify.toml rewrite for ${r}`)
}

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
  assert.equal(PUBLIC_SOURCES.length, 18)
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

  // Admin + Razorpay/course extensibility + key rotation + backup/restore
  const pass = random()
  for (const login of ['admin', 'student']) await createAccount(db, login, pass, login)
  await call('login', { login: 'admin', password: random() }, 401)
  await call('login', { login: 'admin', password: pass })
  const listRes = await call('list', { category: '', topic: '', stage: '', offset: 0 })
  assert.equal(Number(listRes.total), 2)
  assert.equal((await call('detail', { id: leads[0].id })).email, contact.email)

  const draftCourse = { id: 'cbam-v15', title: 'CBAM Course', modules: [{ title: 'Mod 1', lessons: [{ id: 'l1', title: 'Lesson 1', file: 'l1.pdf' }] }] }
  await call('draft', draftCourse)
  await call('review', { id: 'cbam-v15', revision: 1 })
  await call('publish', { id: 'cbam-v15', revision: 1 })
  await call('logout', {})
  await call('session')
  await call('login', { login: 'student', password: pass })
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
