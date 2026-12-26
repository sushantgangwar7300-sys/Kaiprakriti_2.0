# Kai Prakriti dedicated staging capacity plan

**Draft only. Do not execute yet.** No hosting, deployment, billing account,
load generator, test run, or production changes were made. Script:
capacity-staging.k6.js (warm HTML traffic only). k6 runtime validation pending.

## Evidence already collected

- Live bounded smoke: 20/20 HTTP 200, 4 concurrent, mean 382 ms,
  p95 1,087 ms; 9.11 successful requests/s; health and DB readiness passed.
- Local static loopback sample: 160/160 HTTP 200, 8 concurrent, 64.74 ms
  mean, 197.1 ms p95, 66.18 requests/s, no errors.
- Subsequent local tests: 100 and 1,000 cold paced VUs passed; 5,000 and
  10,000 stopped at local queue guard (10,000 warm). 100 synthetic
  conversions at 5 concurrency passed, p95 3,155.6 ms.
- These are not proof of 10,000 active users on production; no external
  capacity test was performed.

## Provision only after explicit owner approval

1. Independent, owner-controlled staging site and its own billing team/project.
   Same-team Netlify deployments share the credit ceiling; an exhausted team
   pauses its sites. Do not use kaiprakriti.com, its aliases, the existing
   production project, or a Deploy Preview on that team for large tests.
2. Match the production commit, CDN rules, static asset versions, function
   memory/regions, schema/indexes and DB connection behavior. Use a new
   database with synthetic rows only. Never copy actual leads or credentials.
   Fake SMTP sink or empty mail credentials; disable GA4, Google OAuth,
   Firebase production config and real webhooks. Verify this by inspecting
   stage settings, not merely believing a marker.
3. Owner chooses a paid or separately funded budget. Create site slug
   kai-prakriti-capacity-staging-<first 12 characters of random 32-hex marker>
   owned by user, under a billing team isolated from production. Add
   /__kp_capacity_test.json to that staging artifact only (not to production).
   It must contain approval (full 32-hex marker), origin (exact HTTPS staging
   origin), testOnly:true, syntheticDataOnly:true, separateBillingTeam:true,
   mailDisabled:true, analyticsDisabled:true, maxApprovedVus (one exact
   stage), maxApprovedStaticRequests (at least 7 × that stage).
   This marker is an anti-mistake check, not an access credential or proof of
   isolation. Verify provider/team ownership and config manually first.
4. Dedicated cloud load generator (Grafana Cloud k6 protocol VUs, or Linux
   machines separate from laptop), with generator CPU/network/RAM monitoring.
   Confirm max VUs per test >= target, geographic zones, actual plan quota and
   cost before starting. Use no existing laptop runner. No CLI overrides of
   the supplied stage/duration/target. Choose the nearest appropriate zone
   and one secondary real-audience zone if supported. Record all zones.

## Gated ramp: one stage per test, inspect before escalating

| Test peak simultaneous paced VUs | Ramp up | Hold | Ramp down | Raw VUH estimate |
| --- | --- | --- | --- | --- |
| 100 | 30 s | 60 s | 30 s | 3.33 |
| 1,000 | 60 s | 120 s | 60 s | 66.67 |
| 5,000 | 120 s | 120 s | 60 s | 416.67 |
| 10,000 | 120 s | 120 s | 60 s | 833.33 |

Use the script with KP_STAGING_ORIGIN, KP_LOAD_APPROVAL, KP_TEST_VUS set
only for the approved, verified staging target. Run each separately on the
external generator. Wait for stage health, metrics and budget before the
next; never run all concurrently. Total raw VUH ~1,320 before any vendor
adjustments/rounding. At 10,000 active paced users, with 60 seconds
average think-time, steady expected activity is around 167 HTML GET/s
(not 10,000 GET/s and not 10,000 simultaneous in-flight requests).
At 5 minutes the rough warm HTML volume for top stage is ~35k requests;
script limits each VU to no more than seven iterations, and operator
preapproves 70k static requests as a conservative upper envelope.

## Separate cold assets and backend pressure

The script deliberately checks only the warm public HTML routes, not
actual browsing or backend capacity. Add a separate cold visitor test once
budgeted: static HTML + actual JS/CSS/hero assets from the staged build
manifest; honor cache; no cache busting or GA calls. Real full-browser
measurements of rendered pages and Web Vitals should use a small separate
sample (e.g. 20 browsers). To prove 10k active users with this mix, test
concurrently at the realistic proportion of new vs cached visitors after
measuring actual transferred bytes. Do not call external third-party
services or real forms.

For the backend, start at 1 synthetic conversion/second, then 2, 5, 10,
20 conversions/s, each for 2 minutes after a 1-minute ramp, and pause
at every gate. Use open-model arrival rate on isolated synthetic DB
and real app validation/session/CSRF/idempotency, mail OFF/sink,
no live addresses or admin data. Conversions can be budget-estimated
as 1-5% of ~167 paced page views/s (1.7-8.4/s); this is an explicit
workload assumption, not measured demand. If analytics/admin reading
needs capacity, measure separately with a tiny number of synthetic
authorized accounts; don't hammer authenticated endpoints from public
VUs. No API pressure script is included until staging identity/DB/sink
are real and approved. Do not bypass rate limits or abuse protection.
If 429s occur because artificial clients share one source, report it
rather than circumventing controls.

Accept a stage only if actual measured VUs reached target during hold,
p95 static <1 sec, p99 static <3 sec, error rate <1%, health and DB ready
before/after, no 429/5xx, no generator saturation (>80% CPU/network or
>85% RAM), and no unexpected dropped iterations. Stop on first unexpected
HTTP status, timeout, resource/budget alert or DB degradation. Backend
target p95 <=3 sec, p99 <=5 sec, no lost/double leads, exactly expected
synthetic queue jobs, no real delivery. A slower baseline must be
optimized and retested. Test open request rate separately if a requirement
is 10,000 requests simultaneously in flight rather than 10,000 active
human-paced users.

## Cost envelope (not a quote)

Netlify current published credit rates: 300/month Free; 2 credits/10k
web requests; 20 credits/GB bandwidth; 10 credits/GB-hour function
compute. Actual account credit usage and plan not checked. On the current
local build, HTML 2,939 B + JS 1,147,569 B + CSS 156,984 B + hero
757,658 B = 2,065,150 B (~2.07 MB raw before compression). 10k cold
visitors downloading all four would be ~20.65 GB uncompressed, about
413 bandwidth credits alone; compression, browser cache, asset choice and
number of requests change the real figure. Upper 70k HTML-only GET budget
would be 14 request credits plus ~4.12 bandwidth credits at raw 2,939 B,
before preflight, other traffic, compute and actual measured overhead.
No production credit risk is acceptable.

Grafana Cloud k6 lists 500 VUH/mo Free; Pro is $19/month including 500
VUH, then starts at $0.15/VUH, with volume adjustments. 10k protocol VUs
× 5 min = 833.33 raw VUH; whole four-stage plan ≈1,320 raw VUH.
Vendor bills from peak/test duration (rather than area under ramp),
with adjustments depending on plan, duration rounding and discounts.
Don't treat free VUH as proof of a 10k per-test limit; check actual
stack quota and calculator. Browser VUs have separate heavier billing.
Open-source k6 is an alternative on dedicated, approved Linux infrastructure;
compute/network/operations costs are separate. Inspect real quotes before
provisioning and obtain owner's explicit budget/hosting/test-window approval.

## Official references, verified 2026-12-26

- Netlify credit rates: https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/how-credits-work/
- Netlify project/team pause limits: https://docs.netlify.com/manage/billing/billing-for-credit-based-plans/billing-faq-for-credit-based-plans/
- Netlify functions limits: https://docs.netlify.com/build/functions/configuration/
- Grafana k6 pricing: https://grafana.com/pricing/#performance-testing
- Grafana pricing methodology: https://grafana.com/docs/grafana-cloud/platform/pricing-and-usage/performance-testing/
- Actual stack max VUs/quotas: https://grafana.com/docs/grafana-cloud/observe-and-act/testing/k6/projects-and-users/stack-limits/
- Open/closed workload model: https://grafana.com/docs/k6/latest/using-k6/scenarios/concepts/open-vs-closed/
- Dedicated load generators: https://grafana.com/docs/k6/latest/testing-guides/running-large-tests/
- k6 thresholds: https://grafana.com/docs/k6/latest/using-k6/thresholds/
