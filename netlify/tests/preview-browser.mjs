import assert from 'node:assert/strict'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { chromium } = require('C:/Users/susha/Kaiprakriti_2.0/review/node_modules/playwright-core')
import { ZodError } from 'zod'
import { fresh, random } from '../lib/security.mjs'
import { database, healthCheck, createAccount } from '../lib/db.mjs'
import { handleApi, PUBLIC_SOURCES } from '../lib/api.mjs'
import { settings } from '../lib/security.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const DIST = path.join(ROOT, 'dist')
const MIME = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  svg: 'image/svg+xml',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  json: 'application/json; charset=utf-8',
}

const SPA_ROUTES = new Set([...PUBLIC_SOURCES, '/admin', '/admin-login'])

const c = settings({
  NODE_ENV: 'development',
  KAI_KEYS: JSON.stringify(fresh()),
  PUBLIC_ORIGIN: 'http://127.0.0.1:4194',
  NOTIFY_RECIPIENT_1: 'notify-1@example.invalid',
  NOTIFY_RECIPIENT_2: 'notify-2@example.invalid',
})
const db = await database(c, { memory: true })
const adminPass = random()
await createAccount(db, 'ops-test', adminPass, 'admin')

let healthMode = 'disabled'

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', 'http://127.0.0.1:4194')
  const cleanPath = urlObj.pathname.length > 1 ? urlObj.pathname.replace(/\/+$/, '') : urlObj.pathname

  if (cleanPath === '/health') {
    if (healthMode === 'unavailable') {
      res.writeHead(503, { 'Content-Type': MIME.json, 'Cache-Control': 'private, no-store' })
      return res.end(JSON.stringify({ ok: false, error: 'Configuration incomplete' }))
    }
    if (healthMode === 'configured') {
      res.writeHead(200, { 'Content-Type': MIME.json, 'Cache-Control': 'private, no-store' })
      return res.end(JSON.stringify({ ok: true, service: 'kai-prakriti-v15', context: 'production', mailActive: true }))
    }
    res.writeHead(200, { 'Content-Type': MIME.json, 'Cache-Control': 'private, no-store' })
    return res.end(JSON.stringify({ ok: true, service: 'kai-prakriti-v15', context: 'deploy-preview', mailActive: false }))
  }
  if (cleanPath === '/ready') {
    await healthCheck(db, 2000)
    res.writeHead(200, { 'Content-Type': MIME.json })
    return res.end(JSON.stringify({ ok: true, db: 'ready' }))
  }

  if (cleanPath.startsWith('/api/v1/')) {
    try {
      const chunks = []
      for await (const ch of req) chunks.push(ch)
      const bodyBuf = Buffer.concat(chunks)
      const webReq = new Request(`http://${req.headers.host}${req.url}`, {
        method: req.method,
        headers: req.headers,
        body: req.method === 'POST' ? bodyBuf : undefined,
      })
      const webRes = await handleApi(db, c, webReq, { clientIp: '127.0.0.1' })
      const outHeaders = {}
      for (const [k, v] of webRes.headers.entries()) {
        if (k.toLowerCase() === 'set-cookie') {
          outHeaders[k] = webRes.headers.getSetCookie ? webRes.headers.getSetCookie() : v
        } else {
          outHeaders[k] = v
        }
      }
      res.writeHead(webRes.status, outHeaders)
      return res.end(Buffer.from(await webRes.arrayBuffer()))
    } catch (err) {
      const status = err?.status || (err instanceof ZodError || err instanceof SyntaxError ? 400 : 500)
      res.writeHead(status, { 'Content-Type': MIME.json })
      return res.end(JSON.stringify({ error: status === 404 ? 'Not Found' : 'Request declined' }))
    }
  }

  if (SPA_ROUTES.has(cleanPath)) {
    res.writeHead(200, { 'Content-Type': MIME.html })
    return res.end(fs.readFileSync(path.join(DIST, 'index.html')))
  }

  const candidate = path.resolve(DIST, cleanPath.slice(1))
  if (candidate.startsWith(DIST) && fs.existsSync(candidate) && fs.lstatSync(candidate).isFile()) {
    const ext = candidate.split('.').pop()?.toLowerCase() || ''
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' })
    return fs.createReadStream(candidate).pipe(res)
  }

  res.writeHead(404)
  res.end('Not Found')
})

await new Promise((r) => server.listen(0, '127.0.0.1', r))
const port = server.address().port
const origin = `http://127.0.0.1:${port}`
c.origins = [origin]

const browser = await chromium.launch({ channel: 'msedge' })
try {
  // Verify unmatched /api/v1/unknown returns 404 JSON (never swallowed by SPA)
  const api404 = await fetch(`${origin}/api/v1/does-not-exist`)
  assert.equal(api404.status, 404)

  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 860 } })
    const errors = []
    page.on('response', (r) => {
      if (
        r.status() >= 400 &&
        !r.url().includes('/api/v1/lead') &&
        !r.url().includes('/api/v1/google-token/status') &&
        !(healthMode === 'unavailable' && r.url().endsWith('/health'))
      ) {
        errors.push(`${r.status()} ${r.url()}`)
      }
    })
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))

    // All 18 public routes: initial load + browser reload (200 OK, zero overflow)
    for (const route of PUBLIC_SOURCES) {
      const r1 = await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded' })
      assert.equal(r1?.status(), 200, `Initial load failed for ${route}`)
      const r2 = await page.reload({ waitUntil: 'domcontentloaded' })
      assert.equal(r2?.status(), 200, `Refresh failed for ${route}`)
      const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
      assert(noOverflow, `Overflow on ${route} at ${width}px`)
    }

    if (width === 390) {
      // Cookie choices are optional; preview can never load the production tag.
      await page.goto(`${origin}/contact`, {waitUntil:'networkidle'})
      const cookieBanner=page.getByTestId('analytics-cookie-consent');
      await cookieBanner.waitFor();
      assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(),0)
      await cookieBanner.getByRole('button',{name:'Essential only',exact:true}).click();
      await cookieBanner.waitFor({state:'hidden'});
      const cookieSettings=page.getByTestId('analytics-cookie-settings');
      await cookieSettings.getByText('Analytics cookies: Off').waitFor();
      await cookieSettings.getByRole('button',{name:'Allow analytics cookies',exact:true}).click();
      await cookieSettings.getByText('Analytics cookies: On').waitFor();
      assert.equal(await page.locator('script[src*="googletagmanager.com/gtag/js"]').count(),0)
      await cookieSettings.getByRole('button',{name:'Withdraw analytics consent',exact:true}).click();
      await cookieSettings.getByText('Analytics cookies: Off').waitFor();
      // 1. Failure check: invalid / rejected submission must NOT show Thank You card
      await page.goto(`${origin}/contact`, { waitUntil: 'networkidle' })
      await page.locator('form.glass input[name=person]').fill('A') // too short (<2 chars) -> server 400
      await page.locator('form.glass input[name=email]').fill('fail@example.invalid')
      await page.locator('form.glass textarea[name=message]').fill('Testing error state')
      await page.locator('form.glass input[name=consent]').check()
      await page.locator('form.glass button[type=submit]').click()
      await page.locator('form.glass output[role=alert]').waitFor({ timeout: 5000 })
      assert.equal(await page.locator('.interest-thanks').count(), 0, 'Thank You card must not render on failed save')

      // 2. Valid contact submission -> Thank You card only after persistence
      await page.locator('form.glass input[name=person]').fill('Synthetic Contact')
      await page.locator('form.glass button[type=submit]').click()
      const contactThanks = page.locator('.interest-thanks[role=status]')
      await contactThanks.waitFor({ timeout: 8000 })
      await contactThanks.getByText(/Thank you, Synthetic/).waitFor()

      // 3. Valid course interest submission on / -> Thank You card only after persistence
      await page.goto(`${origin}/`, { waitUntil: 'networkidle' })
      await page.locator('form.interest input[name=learner]').fill('Synthetic Learner')
      await page.locator('form.interest input[name=email]').fill('learner@example.invalid')
      await page.locator('form.interest input[name=phone]').fill('+91 90000 00002')
      await page.locator('form.interest input[name=role]').fill('ESG Manager')
      await page.locator('form.interest input[name=consent]').check()
      await page.locator('form.interest button[type=submit]').click()
      const courseThanks = page.locator('.interest-thanks[role=status]')
      await courseThanks.waitFor({ timeout: 8000 })
      await courseThanks.getByText(/Thank you, Synthetic/).waitFor()

      const dbLeads = await db.q('select * from leads')
      assert.equal(dbLeads.length, 2)
      const dbJobs = await db.q("select * from outbox where kind='mail'")
      assert.equal(dbJobs.length, 4) // 2 leads x 2 recipients

      // 4. Operator sign-in via /admin-login -> /admin PostgreSQL Encrypted Leads (V15) alongside Firebase panel
      // A stale local flag must never bypass the real server session on a home-screen shortcut.
      await page.evaluate(() => localStorage.setItem('kai_prakriti_admin_auth','true'))
      await page.goto(`${origin}/admin`, { waitUntil: 'networkidle' })
      await page.locator('#v15-admin-login').waitFor({ timeout: 8000 })
      assert.equal(await page.getByText('PostgreSQL Encrypted Leads (V15)').count(),0)
      await page.locator('#v15-admin-login').fill('ops-test')
      await page.locator('#v15-admin-password').fill(adminPass)
      await page.locator('form button[type=submit]').click()
      await page.getByText('PostgreSQL Encrypted Leads (V15)').waitFor({ timeout: 8000 })
      await page.getByText(/2 encrypted records/).waitFor({ timeout: 8000 })
      const directory=page.locator('#v15-lead-directory');
      const leadRow=directory.locator('tbody tr').first();
      const layout=await leadRow.evaluate(e=>getComputedStyle(e).display);
      assert.equal(layout,width===390?'grid':'table-row');
      if(width===390){
        assert(await directory.evaluate(e=>e.scrollWidth<=e.clientWidth+2),'Mobile directory must not overflow horizontally');
        const navigation=page.getByRole('navigation',{name:'Admin sections'});
        assert(await navigation.isVisible());
        for (const button of await navigation.getByRole('button').all()) assert(await button.isVisible());
      }
      await page.getByText('Firebase Firestore Lead Pipeline').waitFor({ timeout: 8000 })
      await page.getByText('Decrypt enquiry').first().click()
      await page.getByText(/learner@example\.invalid/).waitFor({ timeout: 5000 })
      await page.getByText('Enquiries by day (UTC)').waitFor()
      await page.getByRole('button', {name:'Show contact details on this page'}).click()
      await page.getByRole('button', {name:'Hide contact details'}).waitFor()
      await page.getByText(/learner@example\.invalid/).waitFor({timeout:5000})
      await page.getByRole('button', {name:'Hide contact details'}).click()
      await page.getByText(/learner@example\.invalid/).waitFor({state:'hidden'})
      await page.getByRole('combobox', {name:'Filter lead category'}).selectOption('academy')
      await page.getByText(/1 matching enquiries/).waitFor()
      await page.getByRole('combobox', {name:'Filter lead category'}).selectOption('')
      await page.getByText(/2 matching enquiries/).waitFor()

      // 5. Verify V15 Notification Status Banner (disabled -> configured -> unavailable) & absence of misleading legacy banner
      const banner = page.getByTestId('v15-notification-banner')
      await banner.waitFor({ timeout: 5000 })
      await banner.getByText('Notifications disabled (deploy-preview)').waitFor()
      assert.equal(await page.getByText(/Link Required/).count(), 0, 'Misleading Link Required banner must not appear')
      assert.equal(await page.getByText(/via the Gmail API/).count(), 0, 'Misleading Gmail API claim must not appear')

      healthMode = 'configured'
      await banner.getByRole('button', { name: 'Check Status' }).click()
      await banner.getByText('Gmail notifications configured — two recipients').waitFor({ timeout: 5000 })

      healthMode = 'unavailable'
      await banner.getByRole('button', { name: 'Check Status' }).click()
      await banner.getByText('Notification status unavailable').waitFor({ timeout: 5000 })
      healthMode = 'disabled'

      // 6. Verify Analytics tab uses real server-side GA4 endpoint (unconfigured locally) with no fake numbers
      await page.getByRole('button', { name: /Analytics/i }).click()
      const analyticsPanel = page.getByTestId('v15-analytics-panel')
      await analyticsPanel.waitFor({ timeout: 5000 })
      await analyticsPanel.getByText(/Property 554638120/).waitFor()
      await analyticsPanel.getByText('GA4 Reporting Not Configured on Server').waitFor({ timeout: 5000 })
      assert.equal(await page.getByText(/Active Decision-Makers/).count(), 0)
      assert.equal(await page.getByText(/G-KP82910XZ/).count(), 0)

      // Connected data fixture tests UI only; all numbers are synthetic, never sent to GA4.
      const reportRequests = [];
      const report = (label, metrics) => ({status:'ok',rows:[{label,metrics}],rowCount:1,flags:[]})
      await page.route(url => url.pathname === '/api/v1/analytics', async route => {
        const url = new URL(route.request().url())
        const range = url.searchParams.get('range') || '7d'
        reportRequests.push([range,url.searchParams.get('startDate'),url.searchParams.get('endDate')])
        const endDate=url.searchParams.get('endDate') || '2026-12-26'
        const end=Date.parse(endDate+'T00:00:00Z')
        const days=range==='365d'?365:range==='ytd'?360:range==='30d'?30:7
        const startDate=url.searchParams.get('startDate') || (range==='ytd'?'2026-01-01':new Date(end-(days-1)*86400000).toISOString().slice(0,10))
        const count=Math.round((end-Date.parse(startDate+'T00:00:00Z'))/86400000)+1
        const points=Array.from({length:count},(_,i)=>({date:new Date(Date.parse(startDate+'T00:00:00Z')+i*86400000).toISOString().slice(0,10),totalUsers:i%4,sessions:i%5,screenPageViews:i%7}))
        const payload={status:'ok',isEmpty:false,propertyId:'554638120',measurementId:'G-KKZN6CKBR3',range,dateLabel:'Fixture '+range,
          dateRange:{startDate,endDate,days:count,timeZone:'Asia/Kolkata'},refreshedAt:new Date().toISOString(),
          realtime:{activeUsers:2,screenPageViews:3,countries:[{country:'Realtime test country',activeUsers:2,screenPageViews:3}],minutes:Array.from({length:30},(_,i)=>({minutesAgo:29-i,activeUsers:i%2,screenPageViews:i%3})),fetchedAt:new Date().toISOString()},
          aggregate:{totalUsers:23,sessions:45,screenPageViews:113,avgEngagementSeconds:34,engagementRate:.55,topPaths:[{path:'/',screenPageViews:71,totalUsers:23}],channels:[{channel:'Direct',sessions:25,totalUsers:15}],daily:{timeZone:'Asia/Kolkata',completeCalendar:true,points},historicalCountries:{rows:[{country:'Historical fixture '+range,totalUsers:12,screenPageViews:31}],rowCount:1,subjectToThresholding:false,dataLossFromOtherRow:false,sampled:false},business:{
            devices:report('mobile',{activeUsers:12,totalUsers:14,newUsers:7}),
            acquisition:report('fixture / referral',{sessions:14,totalUsers:9}),
            landingPages:report('/academy',{sessions:11,engagedSessions:7,engagementRate:.64}),
            events:report('form_submit',{eventCount:5,keyEvents:2}),
            technology:report('Android',{activeUsers:8,totalUsers:9})
          },fetchedAt:new Date().toISOString()}}
        await route.fulfill({status:200,contentType:'application/json',json:payload})
      })
      await analyticsPanel.getByRole('button',{name:'Refresh',exact:true}).click()
      const countries=analyticsPanel.getByTestId('ga4-historical-countries')
      await countries.getByText('Historical fixture 7d').waitFor({timeout:8000})
      const intelligence=analyticsPanel.getByTestId('v15-ga4-business-intelligence')
      await intelligence.getByRole('heading',{name:'Analytics Intelligence'}).waitFor()
      await intelligence.getByRole('button',{name:'Key events',exact:true}).click()
      await intelligence.getByRole('heading',{name:'Events and business objectives'}).waitFor()
      await intelligence.getByText('form_submit',{exact:true}).first().waitFor()
      const rangeGroup=analyticsPanel.getByRole('group',{name:'Historical report date range'})
      await rangeGroup.getByRole('button',{name:'365 days',exact:true}).click()
      await countries.getByText('Historical fixture 365d').waitFor({timeout:8000})
      await rangeGroup.getByRole('button',{name:'Current year',exact:true}).click()
      await countries.getByText('Historical fixture ytd').waitFor({timeout:8000})
      await rangeGroup.getByRole('button',{name:'Custom',exact:true}).click()
      await analyticsPanel.getByLabel('Start date').fill('2026-12-01')
      await analyticsPanel.getByLabel('End date').fill('2026-12-05')
      await analyticsPanel.getByRole('button',{name:'Apply dates',exact:true}).click()
      await countries.getByText('Historical fixture custom').waitFor({timeout:8000})
      assert(reportRequests.some(r=>r[0]==='custom'&&r[1]==='2026-12-01'&&r[2]==='2026-12-05'))
      assert(reportRequests.some(r=>r[0]==='365d') && reportRequests.some(r=>r[0]==='ytd'))
      await analyticsPanel.getByRole('heading',{name:'Last 30 minutes'}).waitFor()
      assert(await analyticsPanel.evaluate(e=>e.scrollWidth<=e.clientWidth+3),'Analytics section must not overflow mobile width')
      await page.unroute(url=>url.pathname === '/api/v1/analytics')

      // Simulate expiry in a synthetic browser session; focusing must automatically show login.
      await page.context().clearCookies();
      await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
      await page.locator('#v15-admin-login').waitFor({timeout:8000});
      assert.equal(await page.getByTestId('v15-analytics-panel').count(),0);

      console.log('Preview browser: 18 route refreshes + error guard + both forms -> Thank You cards -> /admin + V15 status + GA4 verified')
    }

    assert.equal(errors.length, 0, `Errors at ${width}px: ${errors.join('; ')}`)
    console.log('Edge preview-browser passed at width', width)
    await page.close()
  }
} finally {
  await browser.close()
  server.close()
  await db.close()
}
