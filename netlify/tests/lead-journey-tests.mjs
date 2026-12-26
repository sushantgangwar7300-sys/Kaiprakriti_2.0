import assert from 'node:assert/strict'
import {
  enableJourney, disableJourney, getJourneyConsent, recordJourneyPage,
  recordJourneyLink, snapshotJourney,
} from '../../src/services/leadJourney.ts'
import { normalizeJourney, JOURNEY_MAX_MS } from '../lib/lead-journey.mjs'
import { PUBLIC_SOURCES, handleApi } from '../lib/api.mjs'
import { fresh, id, open, settings } from '../lib/security.mjs'
import { createAccount, database } from '../lib/db.mjs'

// Browser-state helper test: no real site, telemetry, cookies, or network.
const globals = ['sessionStorage', 'navigator', 'location', 'document', 'window']
const originalGlobals = new Map(globals.map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]))
const storage = new Map()
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
  getItem: k => storage.get(k) ?? null,
  setItem: (k, v) => storage.set(k, v),
  removeItem: k => storage.delete(k),
} })
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
  userAgentData: { mobile: true },
  userAgent: 'not-persisted',
} })
const location = new URL('https://kaiprakriti.com/')
Object.defineProperty(globalThis, 'location', { configurable: true, value: location })
Object.defineProperty(globalThis, 'document', { configurable: true, value: {
  referrer: 'https://www.linkedin.com/in/synthetic-private-name?email=private@example.invalid',
} })
const wnd = new EventTarget()
wnd.location = location
Object.defineProperty(globalThis, 'window', { configurable: true, value: wnd })
const realNow = Date.now
let now = realNow()
Date.now = () => now
let journey
try {
  assert.equal(getJourneyConsent(), 'unset')
  recordJourneyPage('/academy')
  recordJourneyLink('/', '/contact')
  assert.equal(storage.size, 0, 'no storage before explicit opt-in')
  assert.equal(snapshotJourney('/contact'), undefined)

  assert(enableJourney('/?tracking=private@example.invalid'))
  assert.equal(getJourneyConsent(), 'active')
  now += 500
  recordJourneyLink('/', '/academy/cbam?email=private@example.invalid')
  recordJourneyPage('/academy/cbam?name=synthetic-private')
  // Disallow cross-site, arbitrary paths and private admin paths.
  recordJourneyLink('/academy/cbam', 'https://external.example.invalid/contact')
  recordJourneyLink('/academy/cbam', '/admin')
  recordJourneyPage('/admin')
  now += 500
  recordJourneyLink('/academy/cbam', '/contact?message=private')
  recordJourneyPage('/contact')
  now += 500
  journey = snapshotJourney('/contact')
  assert.equal(journey.device, 'mobile')
  assert.equal(journey.referrerHost, 'linkedin.com')
  assert.equal(journey.landingPath, '/')
  assert.equal(journey.durationMs, 1500)
  assert.deepEqual(journey.pages.map(x => x.path), ['/', '/academy/cbam', '/contact'])
  assert.deepEqual(journey.actions.map(x => x.kind), ['academy_cta', 'contact_cta', 'form_submit'])
  assert.deepEqual(journey.actions.map(x => x.target), ['/academy/cbam', '/contact', '/contact'])
  assert(!JSON.stringify(journey).includes('private'), 'no query, referrer path or form data')
  assert(!JSON.stringify(journey).includes('not-persisted'))
  assert.equal(storage.has('kp-lead-journey-v1'), true)

  // Safe allowlist and trusted country. Consent, expiry and timing are mandatory.
  const valid = normalizeJourney(journey, now, 'IN', PUBLIC_SOURCES, '/contact')
  assert.equal(valid.country, 'IN')
  assert.equal(valid.actions.length, 3)
  assert.equal(normalizeJourney(journey, now, undefined, PUBLIC_SOURCES, '/contact').country, undefined)
  assert.equal(normalizeJourney({ ...journey, referrerHost: 'private.example.com' }, now, 'IN', PUBLIC_SOURCES, '/contact').referrerHost, undefined)
  assert.equal(normalizeJourney({ ...journey, country: 'US' }, now, 'IN', PUBLIC_SOURCES, '/contact'), undefined)
  assert.equal(normalizeJourney({ ...journey, consent: false }, now, 'IN', PUBLIC_SOURCES, '/contact'), undefined)
  assert.equal(normalizeJourney({ ...journey, durationMs: JOURNEY_MAX_MS + 1 }, now, 'IN', PUBLIC_SOURCES, '/contact'), undefined)
  assert.equal(normalizeJourney({ ...journey, pages: [...journey.pages, { path: '/admin', at: now }] }, now, 'IN', PUBLIC_SOURCES, '/contact'), undefined)
  assert.equal(normalizeJourney({ ...journey, actions: [...journey.actions, { kind: 'form_submit', path: '/contact', target: '/contact?x=private', at: now }] }, now, 'IN', PUBLIC_SOURCES, '/contact'), undefined)
  assert.equal(normalizeJourney({ ...journey, actions: journey.actions.map(a => ({ ...a, clickLabel: 'private' })) }, now, 'IN', PUBLIC_SOURCES, '/contact'), undefined)
  assert.equal(normalizeJourney(journey, now + 60_001, 'IN', PUBLIC_SOURCES, '/contact'), undefined)

  disableJourney()
  assert.equal(getJourneyConsent(), 'declined')
  assert.equal(snapshotJourney('/contact'), undefined)
  assert.equal(storage.has('kp-lead-journey-v1'), false, 'withdrawal clears stored trail')
  assert(enableJourney('/'))
  for (let i = 0; i < 40; i++) {
    now += 10
    recordJourneyLink('/', '/contact')
    recordJourneyPage(i % 2 ? '/academy' : '/contact')
  }
  const bounded = snapshotJourney('/contact')
  assert.equal(bounded.pages.length, 30)
  assert.equal(bounded.actions.length, 30)
  assert.equal(bounded.pages[0].path, '/')
  now += JOURNEY_MAX_MS
  assert.equal(snapshotJourney('/contact'), undefined)
  assert.equal(storage.has('kp-lead-journey-v1'), false, 'expired trail cleared')
} finally {
  Date.now = realNow
  // Restore the Node environment before initializing embedded PostgreSQL.
  for (const name of globals) {
    const desc = originalGlobals.get(name)
    if (desc) Object.defineProperty(globalThis, name, desc)
    else delete globalThis[name]
  }
}

// Real request handler, isolated in-memory PostgreSQL with synthetic leads.
// No production database, live email, or third-party analytics calls.
const origin = 'http://127.0.0.1:4194'
const c = settings({
  NODE_ENV: 'development',
  KAI_KEYS: JSON.stringify(fresh()),
  PUBLIC_ORIGIN: origin,
  NOTIFY_RECIPIENT_1: 'notify-a@example.invalid',
  NOTIFY_RECIPIENT_2: 'notify-b@example.invalid',
})
const db = await database(c, { memory: true })
let cookie = '', csrf = ''
async function call(apiPath, data, countryCode) {
  const req = new Request(origin + '/api/v1/' + apiPath, {
    method: data ? 'POST' : 'GET',
    headers: { cookie, origin, 'x-csrf': csrf, 'content-type': 'application/json' },
    body: data ? JSON.stringify(data) : undefined,
  })
  const res = await handleApi(db, c, req, { clientIp: '127.0.0.1', countryCode })
  assert.equal(res.status, 200)
  const setCookie = res.headers.get('set-cookie')
  if (setCookie) cookie = setCookie.split(';')[0]
  const body = await res.json()
  if (body.csrf) csrf = body.csrf
  return body
}

try {
  await call('session')
  const received = Date.now()
  const optIn = {
    ...journey,
    startedAt: received - journey.durationMs,
    pages: journey.pages.map(p => ({ ...p, at: p.at - journey.startedAt + received - journey.durationMs })),
    actions: journey.actions.map(a => ({ ...a, at: a.at - journey.startedAt + received - journey.durationMs })),
  }
  const lead = {
    name: 'Synthetic Journey Contact',
    email: 'synthetic-journey@example.invalid',
    phone: '+91 9000000000',
    profession: 'Synthetic Profession',
    organisation: 'Synthetic Organisation',
    message: 'A synthetic test request',
    category: 'general', source: '/contact', topic: 'general',
    consent: true, website: '', request: id(),
  }
  const tracked = await call('lead', { ...lead, journey: optIn }, 'IN')
  assert.equal(tracked.saved, true)
  const bare = await call('lead', { ...lead, email: 'legacy@example.invalid', request: id(), profession: undefined }, 'US')
  assert.equal(bare.saved, true)
  const malformed = await call('lead', {
    ...lead, email: 'malformed@example.invalid', request: id(), journey: { ...optIn, consent: false },
  }, 'IN')
  assert.equal(malformed.saved, true, 'invalid telemetry must not prevent enquiry')
  const stored = await db.q('select id, kid, sealed from leads')
  assert.equal(stored.length, 3)
  for (const row of stored) {
    const encoded = JSON.stringify(row)
    for (const secret of ['Synthetic Journey Contact', 'synthetic-journey@example.invalid', 'Synthetic Profession', '/academy/cbam']) {
      assert(!encoded.includes(secret), 'lead details and visit history must be encrypted at rest')
    }
  }
  const decoded = stored.map(r => ({ row: r, payload: open(r.sealed, r.id, c.keys.fields[r.kid]) }))
  const trackedRow = decoded.find(x => x.payload.email === lead.email)
  assert.equal(trackedRow.payload.profession, lead.profession)
  assert.equal(trackedRow.payload.journey.country, 'IN')
  assert.equal(trackedRow.payload.journey.actions.length, 3)
  assert.equal(decoded.find(x => x.payload.email === 'legacy@example.invalid').payload.profession, undefined)
  assert.equal(decoded.find(x => x.payload.email === 'legacy@example.invalid').payload.journey, undefined)
  assert.equal(decoded.find(x => x.payload.email === 'malformed@example.invalid').payload.journey, undefined)
  assert.equal(tracked.ref, trackedRow.row.id.slice(0, 8), 'existing thank-you reference preserved')

  // Details require authentication; reveal authorized behavior remains unchanged.
  await assert.rejects(() => call('detail', { id: trackedRow.row.id }), { status: 401 })
  await createAccount(db, 'journey-admin', 'synthetic-test-password-2026', 'admin')
  await call('login', { login: 'journey-admin', password: 'synthetic-test-password-2026' })
  const detail = await call('detail', { id: trackedRow.row.id })
  assert.equal(detail.profession, lead.profession)
  assert.equal(detail.journey.country, 'IN')
  assert.equal(detail.journey.actions.at(-1).kind, 'form_submit')
  console.log('Lead journey: consent, path/CTA safety, expiry, encrypted storage, legacy/invalid payloads and authenticated detail passed')
} finally { await db.close() }