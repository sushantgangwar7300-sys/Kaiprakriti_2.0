import { digest, open, random, requireOk as ok, safeErrorCode, seal } from './security.mjs'
import { audit } from './db.mjs'
import { fetchBusinessReports } from './ga4-business.mjs'

const GA_SCOPE = 'https://www.googleapis.com/auth/analytics.readonly'
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke'
const DATA_API_BASE = 'https://analyticsdata.googleapis.com/v1beta/properties'
const PROD_CALLBACK_URI = 'https://kaiprakriti.com/api/v1/analytics/oauth/callback'
const MEASUREMENT_ID = 'G-KKZN6CKBR3'
const FIXED_PROPERTY_ID = '554638120'
const REALTIME_TTL_MS = 60_000
const AGGREGATE_TTL_MS = 600_000
const AGGREGATE_CACHE_LIMIT = 12
const PROPERTY_TIMEZONE = "Asia/Kolkata"
const DAY_MS = 86_400_000
const STATE_TTL_MS = 600_000
const UPSTREAM_TIMEOUT_MS = 8_000

let tokenCache = { propertyId: '', token: '', expiresAt: 0 }
let realtimeCache = { propertyId: '', data: null, expiresAt: 0 }
const aggregateCache = new Map()

export function clearGa4Cache() {
  tokenCache = { propertyId: '', token: '', expiresAt: 0 }
  realtimeCache = { propertyId: '', data: null, expiresAt: 0 }
  aggregateCache.clear()
}

function resolveGa4Config(c) {
  const env = c.env || {}
  const clientId = typeof env.GA4_OAUTH_CLIENT_ID === 'string' ? env.GA4_OAUTH_CLIENT_ID.trim() : ''
  const clientSecret = typeof env.GA4_OAUTH_CLIENT_SECRET === 'string' ? env.GA4_OAUTH_CLIENT_SECRET.trim() : ''
  const rawProp = typeof env.GA4_PROPERTY_ID === 'string' ? env.GA4_PROPERTY_ID.trim() : ''
  const propertyId = /^\d{5,20}$/.test(rawProp) ? rawProp : FIXED_PROPERTY_ID
  const redirectUri = c.prod
    ? PROD_CALLBACK_URI
    : typeof env.GA4_OAUTH_REDIRECT_URI === 'string' && env.GA4_OAUTH_REDIRECT_URI.trim()
      ? env.GA4_OAUTH_REDIRECT_URI.trim()
      : PROD_CALLBACK_URI
  return { clientId, clientSecret, propertyId, redirectUri, configured: Boolean(clientId && clientSecret) }
}

async function postGa(propertyId, method, body, token, fetchImpl) {
  const res = await fetchImpl(`${DATA_API_BASE}/${propertyId}:${method}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  })
  if (!res.ok) {
    throw Object.assign(new Error('ga_upstream'), { code: `GA_HTTP_${res.status}` })
  }
  return res.json()
}

async function refreshAccessToken(db, c, cfg, fetchImpl, now) {
  if (tokenCache.propertyId === cfg.propertyId && tokenCache.token && tokenCache.expiresAt > now + 60_000) {
    return tokenCache.token
  }
  const [conn] = await db.q('select * from ga4_connections where property_id=$1', [cfg.propertyId])
  if (!conn) return null

  const secretData = open(conn.sealed, cfg.propertyId, c.keys.fields[conn.kid])
  if (!secretData?.refreshToken) return null

  const res = await fetchImpl(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      refresh_token: secretData.refreshToken,
      grant_type: 'refresh_token',
    }).toString(),
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  })
  if (!res.ok) {
    throw Object.assign(new Error('oauth_refresh_failed'), { code: `GA_AUTH_${res.status}` })
  }
  const json = await res.json()
  if (!json.access_token) {
    throw Object.assign(new Error('oauth_empty'), { code: 'GA_AUTH_EMPTY' })
  }
  tokenCache = {
    propertyId: cfg.propertyId,
    token: json.access_token,
    expiresAt: now + Number(json.expires_in || 3600) * 1000,
  }
  return tokenCache.token
}

export async function startGa4OAuth(db, c, sessionDigest, accountId, now = Date.now()) {
  const cfg = resolveGa4Config(c)
  ok(cfg.configured, 400)
  const state = random()
  const codeVerifier = random()
  const codeChallenge = digest(codeVerifier)
  const kid = c.keys.active
  const sealedVerifier = seal({ codeVerifier }, state, c.keys.fields[kid])

  await db.tx(async (q) => {
    await q('delete from ga4_oauth_states where expires<$1', [now])
    await q(
      'insert into ga4_oauth_states(state,session_digest,account_id,kid,sealed_verifier,expires) values($1,$2,$3,$4,$5,$6)',
      [state, sessionDigest, accountId, kid, sealedVerifier, now + STATE_TTL_MS],
    )
    await audit(q, accountId, 'ga4-oauth-start', cfg.propertyId)
  })

  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    response_type: 'code',
    scope: GA_SCOPE,
    access_type: 'offline',
    prompt: 'consent',
    state,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  })
  return { authUrl: `${AUTH_URL}?${params.toString()}` }
}

export async function handleGa4OAuthCallback(db, c, url, sessionDigest, accountId, opts = {}) {
  const cfg = resolveGa4Config(c)
  const fetchImpl = opts.fetchImpl || globalThis.fetch
  const now = Number(opts.now || Date.now())

  if (!cfg.configured) return '/admin?ga4=unconfigured'
  if (url.searchParams.get('error')) return '/admin?ga4=denied'

  const code = url.searchParams.get('code') || ''
  const state = url.searchParams.get('state') || ''
  if (!code || !state) return '/admin?ga4=error'

  // Consume one-time state bound to the active authenticated admin session & account
  const consumed = await db.tx(async (q) => {
    const [row] = await q(
      'delete from ga4_oauth_states where state=$1 and session_digest=$2 and account_id=$3 and expires>$4 returning *',
      [state, sessionDigest, accountId, now],
    )
    return row || null
  })
  if (!consumed) return '/admin?ga4=invalid_state'

  let codeVerifier = ''
  try {
    const opened = open(consumed.sealed_verifier, state, c.keys.fields[consumed.kid])
    codeVerifier = opened?.codeVerifier || ''
  } catch {
    return '/admin?ga4=invalid_state'
  }
  if (!codeVerifier) return '/admin?ga4=invalid_state'

  try {
    const tokenRes = await fetchImpl(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: cfg.redirectUri,
        grant_type: 'authorization_code',
        code_verifier: codeVerifier,
      }).toString(),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    })
    if (!tokenRes.ok) return '/admin?ga4=error'

    const tokenJson = await tokenRes.json()
    const grantedScopes = String(tokenJson.scope || '').split(/\s+/).filter(Boolean)
    if (!grantedScopes.includes(GA_SCOPE)) {
      return '/admin?ga4=insufficient_scope'
    }
    if (!tokenJson.access_token || !tokenJson.refresh_token) {
      return '/admin?ga4=missing_refresh_token'
    }

    // Confirm actual GA4 property 554638120 can be read before persisting refresh token
    try {
      await postGa(
        cfg.propertyId,
        'runRealtimeReport',
        { metrics: [{ name: 'activeUsers' }], limit: 1 },
        tokenJson.access_token,
        fetchImpl,
      )
    } catch {
      return '/admin?ga4=no_property_access'
    }

    const kid = c.keys.active
    const sealed = seal(
      {
        refreshToken: tokenJson.refresh_token,
        scope: GA_SCOPE,
        connectedBy: accountId,
        connectedAt: now,
      },
      cfg.propertyId,
      c.keys.fields[kid],
    )

    await db.tx(async (q) => {
      await q(
        'insert into ga4_connections(property_id,kid,sealed,updated) values($1,$2,$3,$4) on conflict(property_id) do update set kid=$2,sealed=$3,updated=$4',
        [cfg.propertyId, kid, sealed, now],
      )
      await audit(q, accountId, 'ga4-connect', cfg.propertyId)
    })

    clearGa4Cache()
    tokenCache = {
      propertyId: cfg.propertyId,
      token: tokenJson.access_token,
      expiresAt: now + Number(tokenJson.expires_in || 3600) * 1000,
    }
    return '/admin?ga4=connected'
  } catch {
    return '/admin?ga4=error'
  }
}

export async function disconnectGa4(db, c, accountId, opts = {}) {
  const cfg = resolveGa4Config(c)
  const fetchImpl = opts.fetchImpl || globalThis.fetch
  const [conn] = await db.q('select * from ga4_connections where property_id=$1', [cfg.propertyId])
  if (conn) {
    try {
      const secretData = open(conn.sealed, cfg.propertyId, c.keys.fields[conn.kid])
      if (secretData?.refreshToken) {
        await fetchImpl(REVOKE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ token: secretData.refreshToken }).toString(),
          signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
        }).catch(() => {})
      }
    } catch {
      // Ignore decrypt/revoke failure on disconnect
    }
    await db.tx(async (q) => {
      await q('delete from ga4_connections where property_id=$1', [cfg.propertyId])
      await audit(q, accountId, 'ga4-disconnect', cfg.propertyId)
    })
  }
  clearGa4Cache()
  return { disconnected: true }
}

function numMetric(row, idx) {
  return Number(row?.metricValues?.[idx]?.value || 0)
}

function validChartReport(raw) {
  return Boolean(raw && (Array.isArray(raw.rows) || raw.rowCount === 0 || Array.isArray(raw.dimensionHeaders)))
}

function reportRows(raw) {
  return Array.isArray(raw?.rows) ? raw.rows : []
}

// Minutes are buckets 29 minutes ago through the current, partial minute.
// Users in separate minutes are NOT additive (one visitor may appear in several).
function parseMinutes(raw) {
  if (!validChartReport(raw)) return null
  const values = new Map()
  for (const row of reportRows(raw)) {
    const label = row?.dimensionValues?.[0]?.value
    if (typeof label !== 'string' || !/^\d{1,2}$/.test(label) || Number(label) > 29) return null
    const minute = Number(label)
    values.set(minute, { minutesAgo: minute, activeUsers: numMetric(row, 0), screenPageViews: numMetric(row, 1) })
  }
  return Array.from({ length: 30 }, (_, i) => {
    const minutesAgo = 29 - i
    return values.get(minutesAgo) || { minutesAgo, activeUsers: 0, screenPageViews: 0 }
  })
}

// The API returns dates in the property's timezone, not the server/browser timezone.
function parseDaily(raw, selected) {
  if (!validChartReport(raw)) return null
  const values = new Map()
  for (const row of reportRows(raw)) {
    const label = row?.dimensionValues?.[0]?.value
    if (typeof label !== 'string' || !/^\d{8}$/.test(label)) return null
    const date = label.slice(0, 4) + '-' + label.slice(4, 6) + '-' + label.slice(6)
    values.set(date, { date, totalUsers: numMetric(row, 0), sessions: numMetric(row, 1), screenPageViews: numMetric(row, 2) })
  }
  const timeZone = typeof raw.metadata?.timeZone === 'string' ? raw.metadata.timeZone : selected.timeZone
  const seed = Date.parse(selected.startDate + 'T00:00:00Z')
  if (raw.metadata?.subjectToThresholding !== true && raw.metadata?.dataLossFromOtherRow !== true &&
      !(Array.isArray(raw.metadata?.samplingMetadatas) && raw.metadata.samplingMetadatas.length)) {
    const points = Array.from({ length: selected.days }, (_, i) => {
      const date = new Date(seed + i * DAY_MS).toISOString().slice(0, 10)
      return values.get(date) || { date, totalUsers: 0, sessions: 0, screenPageViews: 0 }
    })
    return { timeZone, completeCalendar: true, points }
  }
  return { timeZone, completeCalendar: false, points: [...values.values()].sort((a, b) => a.date.localeCompare(b.date)) }
}

function parseRealtime(totalsRaw, countriesRaw, minutesRaw, now) {
  // Totals come from an undimensioned runRealtimeReport call (never summed across country rows)
  const tRow = Array.isArray(totalsRaw?.rows) ? totalsRaw.rows[0] : null
  const activeUsers = numMetric(tRow, 0)
  const screenPageViews = numMetric(tRow, 1)
  const countries = (Array.isArray(countriesRaw?.rows) ? countriesRaw.rows : []).map((r) => ({
    country: r?.dimensionValues?.[0]?.value || 'Unknown',
    activeUsers: numMetric(r, 0),
    screenPageViews: numMetric(r, 1),
  }))
  return { activeUsers, screenPageViews, countries, minutes: parseMinutes(minutesRaw), fetchedAt: new Date(now).toISOString() }
}

function parseHistoricalCountries(raw) {
  if (!validChartReport(raw)) return null
  const rows = []
  for (const row of reportRows(raw)) {
    const country = row?.dimensionValues?.[0]?.value
    const values = row?.metricValues
    if (typeof country !== 'string' || !Array.isArray(values) || values.length < 2 ||
        values.slice(0, 2).some(metric => typeof metric.value !== 'string' || !/^\d+$/.test(metric.value) || !Number.isSafeInteger(Number(metric.value)))) return null
    rows.push({
      country: country.trim() || '(not set)',
      totalUsers: numMetric(row, 0),
      screenPageViews: numMetric(row, 1),
    })
  }
  rows.sort((a, b) => b.totalUsers - a.totalUsers || a.country.localeCompare(b.country))
  return {
    rows,
    rowCount: Number.isSafeInteger(raw.rowCount) && raw.rowCount >= rows.length ? raw.rowCount : rows.length,
    subjectToThresholding: raw.metadata?.subjectToThresholding === true,
    dataLossFromOtherRow: raw.metadata?.dataLossFromOtherRow === true,
    sampled: Array.isArray(raw.metadata?.samplingMetadatas) && raw.metadata.samplingMetadatas.length > 0,
  }
}

function parseAggregate(summaryRaw, pathsRaw, channelsRaw, dailyRaw, countryRaw, business, selected, now) {
  const sRow = Array.isArray(summaryRaw?.rows) ? summaryRaw.rows[0] : null
  const totalUsers = numMetric(sRow, 0)
  const sessions = numMetric(sRow, 1)
  const screenPageViews = numMetric(sRow, 2)
  const totalEngagementSec = numMetric(sRow, 3)
  const engagementRate = numMetric(sRow, 4)
  const avgEngagementSeconds = sessions > 0 ? Math.round(totalEngagementSec / sessions) : 0

  const topPaths = (Array.isArray(pathsRaw?.rows) ? pathsRaw.rows : []).map((r) => ({
    path: r?.dimensionValues?.[0]?.value || '/',
    screenPageViews: numMetric(r, 0),
    totalUsers: numMetric(r, 1),
  }))

  const channels = (Array.isArray(channelsRaw?.rows) ? channelsRaw.rows : []).map((r) => ({
    channel: r?.dimensionValues?.[0]?.value || 'Unassigned',
    sessions: numMetric(r, 0),
    totalUsers: numMetric(r, 1),
  }))

  return {
    totalUsers,
    sessions,
    screenPageViews,
    avgEngagementSeconds,
    engagementRate,
    topPaths,
    channels,
    daily: parseDaily(dailyRaw, selected),
    historicalCountries: parseHistoricalCountries(countryRaw),
    business,
    fetchedAt: new Date(now).toISOString(),
  }
}

function propertyToday(now) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: PROPERTY_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(now)).map(v => [v.type, v.value]))
  return p.year + '-' + p.month + '-' + p.day
}
function realIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const ms = Date.parse(value + 'T00:00:00Z')
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value
}
function isoShift(value, days) {
  return new Date(Date.parse(value + 'T00:00:00Z') + days * DAY_MS).toISOString().slice(0, 10)
}

export function resolveGa4Range(range = '7d', dates = {}, now = Date.now()) {
  ok(['7d', '30d', '365d', 'ytd', 'custom'].includes(range), 400)
  const today = propertyToday(now)
  const { startDate: customStart, endDate: customEnd } = dates
  let startDate, endDate, label
  if (range === 'custom') {
    ok(realIsoDate(customStart) && realIsoDate(customEnd) && customStart <= customEnd && customEnd <= today, 400)
    startDate = customStart
    endDate = customEnd
    label = 'Custom range'
  } else {
    ok(customStart === undefined && customEnd === undefined, 400)
    endDate = today
    if (range === 'ytd') {
      startDate = today.slice(0, 4) + '-01-01'
      label = 'Current year'
    } else {
      const days = range === '365d' ? 365 : range === '30d' ? 30 : 7
      startDate = isoShift(today, -(days - 1))
      label = 'Last ' + days + ' days'
    }
  }
  const days = Math.round((Date.parse(endDate + 'T00:00:00Z') - Date.parse(startDate + 'T00:00:00Z')) / DAY_MS) + 1
  ok(days >= 1 && days <= 366, 400)
  return { startDate, endDate, days, timeZone: PROPERTY_TIMEZONE, dateLabel: label + ' (' + startDate + ' to ' + endDate + ')' }
}

function getAggregateCacheEntry(key, now) {
  for (const [k, value] of aggregateCache) if (value.expiresAt <= now) aggregateCache.delete(k)
  const entry = aggregateCache.get(key)
  if (entry) {
    aggregateCache.delete(key)
    aggregateCache.set(key, entry)
  }
  return entry
}
function putAggregateCacheEntry(key, value) {
  aggregateCache.delete(key)
  aggregateCache.set(key, value)
  while (aggregateCache.size > AGGREGATE_CACHE_LIMIT) aggregateCache.delete(aggregateCache.keys().next().value)
}

export async function queryGa4Analytics(db, c, range = '7d', opts = {}) {
  const now = Number(opts.now ?? Date.now())
  const selected = resolveGa4Range(range, { startDate: opts.startDate, endDate: opts.endDate }, now)
  const { startDate, endDate, dateLabel } = selected
  const cfg = resolveGa4Config(c)
  if (!cfg.configured) {
    return {
      httpStatus: 200,
      payload: {
        status: 'unconfigured',
        propertyId: cfg.propertyId,
        measurementId: MEASUREMENT_ID,
      },
    }
  }

  const fetchImpl = opts.fetchImpl || globalThis.fetch


  try {
    const rtFresh = realtimeCache.propertyId === cfg.propertyId && realtimeCache.data && realtimeCache.expiresAt > now
    const aggKey = cfg.propertyId + ":" + startDate + ":" + endDate
    const aggEntry = getAggregateCacheEntry(aggKey, now)
    const aggFresh = Boolean(aggEntry && aggEntry.expiresAt > now)

    let realtime = rtFresh ? realtimeCache.data : null
    let aggregate = aggFresh ? aggEntry.data : null

    if (!rtFresh || !aggFresh) {
      const token = await refreshAccessToken(db, c, cfg, fetchImpl, now)
      if (!token) {
        return {
          httpStatus: 200,
          payload: {
            status: 'disconnected',
            propertyId: cfg.propertyId,
            measurementId: MEASUREMENT_ID,
          },
        }
      }

      const tasks = []
      if (!rtFresh) {
        tasks.push(
          Promise.all([
            postGa(
              cfg.propertyId,
              'runRealtimeReport',
              {
                metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
              },
              token,
              fetchImpl,
            ),
            postGa(
              cfg.propertyId,
              'runRealtimeReport',
              {
                dimensions: [{ name: 'country' }],
                metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
                limit: 10,
              },
              token,
              fetchImpl,
            ),
            postGa(
              cfg.propertyId,
              'runRealtimeReport',
              {
                dimensions: [{ name: 'minutesAgo' }],
                metrics: [{ name: 'activeUsers' }, { name: 'screenPageViews' }],
                minuteRanges: [{ startMinutesAgo: 29, endMinutesAgo: 0 }],
              },
              token,
              fetchImpl,
            ).catch(() => null),
          ]).then(([totalsRaw, countriesRaw, minutesRaw]) => {
            realtime = parseRealtime(totalsRaw, countriesRaw, minutesRaw, now)
            realtimeCache = { propertyId: cfg.propertyId, data: realtime, expiresAt: now + REALTIME_TTL_MS }
          }),
        )
      }

      if (!aggFresh) {
        tasks.push(
          Promise.all([
            postGa(
              cfg.propertyId,
              'runReport',
              {
                dateRanges: [{ startDate, endDate }],
                metrics: [
                  { name: 'totalUsers' },
                  { name: 'sessions' },
                  { name: 'screenPageViews' },
                  { name: 'userEngagementDuration' },
                  { name: 'engagementRate' },
                ],
              },
              token,
              fetchImpl,
            ),
            postGa(
              cfg.propertyId,
              'runReport',
              {
                dateRanges: [{ startDate, endDate }],
                dimensions: [{ name: 'pagePath' }],
                metrics: [{ name: 'screenPageViews' }, { name: 'totalUsers' }],
                orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
                limit: 10,
              },
              token,
              fetchImpl,
            ),
            postGa(
              cfg.propertyId,
              'runReport',
              {
                dateRanges: [{ startDate, endDate }],
                dimensions: [{ name: 'sessionDefaultChannelGroup' }],
                metrics: [{ name: 'sessions' }, { name: 'totalUsers' }],
                orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
                limit: 10,
              },
              token,
              fetchImpl,
            ),
            postGa(
              cfg.propertyId,
              'runReport',
              {
                dateRanges: [{ startDate, endDate }],
                dimensions: [{ name: 'date' }],
                metrics: [{ name: 'totalUsers' }, { name: 'sessions' }, { name: 'screenPageViews' }],
                orderBys: [{ dimension: { dimensionName: 'date' } }],
                keepEmptyRows: true,
                limit: 366,
              },
              token,
              fetchImpl,
            ).catch(() => null),
            postGa(
              cfg.propertyId,
              'runReport',
              {
                dateRanges: [{ startDate, endDate }],
                dimensions: [{ name: 'country' }],
                metrics: [{ name: 'totalUsers' }, { name: 'screenPageViews' }],
                orderBys: [{ metric: { metricName: 'totalUsers' }, desc: true }],
                limit: 12,
              },
              token,
              fetchImpl,
            ).catch(() => null),
            fetchBusinessReports(body => postGa(cfg.propertyId, 'runReport', body, token, fetchImpl), { startDate, endDate }).catch(() => null),
          ]).then(([summaryRaw, pathsRaw, channelsRaw, dailyRaw, countryRaw, business]) => {
            aggregate = parseAggregate(summaryRaw, pathsRaw, channelsRaw, dailyRaw, countryRaw, business, selected, now)
            putAggregateCacheEntry(aggKey, { data: aggregate, expiresAt: now + AGGREGATE_TTL_MS })
          }),
        )
      }

      await Promise.all(tasks)
    }

    const isEmpty =
      realtime.activeUsers === 0 &&
      realtime.screenPageViews === 0 &&
      aggregate.totalUsers === 0 &&
      aggregate.sessions === 0 &&
      aggregate.screenPageViews === 0

    return {
      httpStatus: 200,
      payload: {
        status: 'ok',
        isEmpty,
        propertyId: cfg.propertyId,
        measurementId: MEASUREMENT_ID,
        range,
        dateLabel,
        dateRange: { startDate, endDate, days: selected.days, timeZone: selected.timeZone },
        refreshedAt: new Date(now).toISOString(),
        realtime,
        aggregate,
      },
    }
  } catch (err) {
    return {
      httpStatus: 502,
      payload: {
        status: 'upstream_error',
        code: safeErrorCode(err),
        propertyId: cfg.propertyId,
        measurementId: MEASUREMENT_ID,
      },
    }
  }
}
