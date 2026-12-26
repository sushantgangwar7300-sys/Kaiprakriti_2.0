// GA4 Core Reporting: https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema
// Only aggregate reporting dimensions; no query strings, user IDs, or personal data.
const REPORTS = Object.freeze([
  { key: 'devices', dimension: 'deviceCategory', metrics: ['activeUsers', 'totalUsers', 'newUsers'], limit: 10 },
  { key: 'acquisition', dimension: 'sessionSourceMedium', metrics: ['sessions', 'totalUsers'], limit: 10 },
  { key: 'landingPages', dimension: 'landingPage', metrics: ['sessions', 'engagedSessions', 'engagementRate'], limit: 10 },
  { key: 'events', dimension: 'eventName', metrics: ['eventCount', 'keyEvents'], limit: 20 },
  { key: 'technology', dimension: 'operatingSystem', metrics: ['activeUsers', 'totalUsers'], limit: 10 },
])

const unavailable = () => ({ status: 'unavailable', rows: [], rowCount: null, flags: [] })

function parseReport(raw, spec) {
  if (!raw || typeof raw !== 'object' || raw.dimensionHeaders?.length !== 1 || raw.dimensionHeaders[0]?.name !== spec.dimension ||
      !Array.isArray(raw.metricHeaders) || raw.metricHeaders.length !== spec.metrics.length ||
      raw.metricHeaders.some((header, index) => header?.name !== spec.metrics[index])) {
    return unavailable()
  }
  if (raw.rows != null && !Array.isArray(raw.rows)) return unavailable()
  const metadata = raw.metadata || {}
  // Restricted metrics may be returned as zero; do not present them as genuine zeroes.
  if (Array.isArray(metadata.schemaRestrictionResponse?.activeMetricRestrictions) &&
      metadata.schemaRestrictionResponse.activeMetricRestrictions.length) return unavailable()
  const flags = []
  if (metadata.subjectToThresholding === true) flags.push('privacyThreshold')
  if (metadata.dataLossFromOtherRow === true) flags.push('otherRow')
  if (Array.isArray(metadata.samplingMetadatas) && metadata.samplingMetadatas.length) flags.push('sampled')
  if (Array.isArray(metadata.dataTruncationReasons) && metadata.dataTruncationReasons.length) flags.push('truncated')
  const rows = []
  let invalid = false
  for (const row of (raw.rows || []).slice(0, spec.limit)) {
    const value = row?.dimensionValues?.[0]?.value
    if (typeof value !== 'string' || !Array.isArray(row.metricValues) || row.metricValues.length !== spec.metrics.length) {
      invalid = true
      continue
    }
    const metrics = {}
    let valid = true
    spec.metrics.forEach((name, index) => {
      const rawValue = row.metricValues[index]?.value
      const number = typeof rawValue === 'string' && rawValue.trim() !== '' ? Number(rawValue) : NaN
      if (!Number.isFinite(number) || number < 0 || (name === 'engagementRate' && number > 1)) valid = false
      else metrics[name] = number
    })
    if (!valid) {
      invalid = true
      continue
    }
    // Plain display string only; avoid extremely large or empty labels.
    let label = value.trim().slice(0, 300) || '(not set)'
    if (spec.dimension === 'landingPage') label = label.split('?')[0].split('#')[0] || '(not set)'
    rows.push({ label, metrics })
  }
  if (invalid) flags.push('incompleteRows')
  rows.sort((a, b) => b.metrics[spec.metrics[0]] - a.metrics[spec.metrics[0]])
  const rowCount = Number.isSafeInteger(raw.rowCount) && raw.rowCount >= rows.length ? raw.rowCount :
    rows.length === 0 && !invalid && raw.rowCount == null ? 0 : null
  if (rowCount !== null && rowCount > rows.length) flags.push('topRowsOnly')
  if (rows.length === 0 && invalid) return unavailable()
  if (rows.length === 0 && metadata.emptyReason) flags.push('reportedEmpty')
  return {
    status: flags.some(flag => flag !== 'topRowsOnly' && flag !== 'reportedEmpty') ? 'limited' : rows.length ? 'ok' : 'empty',
    rows, rowCount, flags,
  }
}

async function getReport(runReport, dateRange, spec) {
  try {
    const raw = await runReport({
      dateRanges: [{ startDate: dateRange.startDate, endDate: dateRange.endDate }],
      dimensions: [{ name: spec.dimension }],
      metrics: spec.metrics.map(name => ({ name })),
      orderBys: [{ metric: { metricName: spec.metrics[0] }, desc: true }],
      limit: spec.limit,
      keepEmptyRows: false,
    })
    return parseReport(raw, spec)
  } catch {
    // A provider/quota/network failure here never breaks the core report.
    return unavailable()
  }
}

// Fetch no more than two optional reports concurrently and no more than five total per
// historical refresh. The caller owns token authorization, timeout and historical cache.
export async function fetchBusinessReports(runReport, dateRange) {
  const result = Object.fromEntries(REPORTS.map(spec => [spec.key, unavailable()]))
  const start = Date.now()
  for (let offset = 0; offset < REPORTS.length; offset += 2) {
    // Don't compound a slow Google response. Preserve those reports already retrieved.
    if (offset && Date.now() - start >= 8000) break
    await Promise.all(REPORTS.slice(offset, offset + 2).map(async spec => {
      result[spec.key] = await getReport(runReport, dateRange, spec)
    }))
  }
  return result
}

export const queryGa4BusinessReports = fetchBusinessReports
