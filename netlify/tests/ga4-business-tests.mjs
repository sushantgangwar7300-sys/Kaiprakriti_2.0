import assert from 'node:assert/strict'
import { fetchBusinessReports } from '../lib/ga4-business.mjs'

const dateRange = { startDate: '2026-01-01', endDate: '2026-12-26' }
let requests = 0, active = 0, peak = 0
const result = await fetchBusinessReports(async request => {
  requests += 1
  active += 1
  peak = Math.max(peak, active)
  try {
    assert.deepEqual(request.dateRanges, [dateRange])
    assert.equal(request.dimensions.length, 1)
    assert(request.limit <= 20)
    await new Promise(resolve => setTimeout(resolve, 5))
    const dimension = request.dimensions[0].name
    if (dimension === 'operatingSystem') throw new Error('mock quota failure')
    const labels = dimension === 'deviceCategory' ? ['mobile', 'desktop'] : ['test']
    const headers = {
      dimensionHeaders: request.dimensions,
      metricHeaders: request.metrics,
    }
    if (dimension === 'eventName') return { ...headers, rowCount: 0, metadata: { subjectToThresholding: true } }
    const rows = labels.map((label, index) => ({
      dimensionValues: [{ value: dimension === 'landingPage' ? '/test?private=remove' : label }],
      metricValues: request.metrics.map(({ name }) => ({
        value: name === 'engagementRate' ? '0.5' : String(index ? 5 : 10),
      })),
    }))
    return { ...headers, rows, rowCount: dimension === 'sessionSourceMedium' ? 24 : rows.length }
  } finally {
    active -= 1
  }
}, dateRange)
assert.equal(requests, 5)
assert.equal(peak, 2)
assert.equal(result.devices.status, 'ok')
assert.equal(result.devices.rows[0].label, 'mobile')
assert.equal(result.devices.rows[0].metrics.totalUsers, 10)
assert(result.acquisition.flags.includes('topRowsOnly'))
assert.equal(result.landingPages.rows[0].label, '/test')
assert.equal(result.events.status, 'limited')
assert.deepEqual(result.events.rows, [])
assert.equal(result.technology.status, 'unavailable')
assert.deepEqual(result.technology.rows, [])

const malformed = await fetchBusinessReports(async request => ({
  dimensionHeaders: request.dimensions,
  metricHeaders: request.metrics,
  rowCount: 1,
  rows: [{
    dimensionValues: [{ value: '(not set)' }],
    metricValues: request.metrics.map(() => ({ value: 'invalid' })),
  }],
}), dateRange)
assert(Object.values(malformed).every(item => item.status === 'unavailable' && item.rows.length === 0))
const empty = await fetchBusinessReports(async request => ({
  dimensionHeaders: request.dimensions,
  metricHeaders: request.metrics,
  rowCount: 0,
}), dateRange)
assert(Object.values(empty).every(item => item.status === 'empty'))
console.log('GA4 business intelligence synthetic tests passed')
