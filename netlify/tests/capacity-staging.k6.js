// STAGING-ONLY HTTP protocol benchmark. Never run against live Kai Prakriti,
// the existing Deploy Preview, or the same Netlify billing team as production.
// This is a draft harness; it has not been executed or validated with k6 yet.
import http from 'k6/http';
import { check, sleep } from 'k6';
import execution from 'k6/execution';

const origin = __ENV.KP_STAGING_ORIGIN || '';
const approval = __ENV.KP_LOAD_APPROVAL || '';
const peakText = __ENV.KP_TEST_VUS || '';
const peak = Number(peakText);

if (!/^https:\/\/kai-prakriti-capacity-staging-[a-f0-9]{12}\.netlify\.app$/.test(origin)) {
  throw new Error('Refusing target: dedicated, verified capacity staging origin required.');
}
if (!/^[a-f0-9]{32}$/.test(approval) || !origin.includes('-' + approval.slice(0,12) + '.netlify.app')) {
  throw new Error('Refusing run: staging approval marker must correspond to the isolated site.');
}
if (!['100','1000','5000','10000'].includes(peakText)) {
  throw new Error('Specify exactly one approved stage: 100, 1000, 5000 or 10000.');
}

const profile = peak === 100 ? ['30s','60s','30s']
  : peak === 1000 ? ['60s','120s','60s']
  : ['120s','120s','60s'];

export const options = {
  discardResponseBodies: true,
  maxRedirects: 0,
  scenarios: {
    paced_visitors: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: profile[0], target: peak },
        { duration: profile[1], target: peak },
        { duration: profile[2], target: 0 },
      ],
      gracefulRampDown: '5s',
      gracefulStop: '5s',
    },
  },
  thresholds: {
    'http_req_failed{phase:load}': [{threshold: 'rate<0.01', abortOnFail: true, delayAbortEval: '30s'}],
    'http_req_duration{phase:load}': [{threshold: 'p(95)<1000', abortOnFail: true, delayAbortEval: '30s'}],
    'checks{phase:load}': ['rate>0.99'],
  },
};

// All preflight calls are staging-only and read-only. The marker must be
// published ONLY to the isolated staging project, never to the live repo.
function jsonGet(path) {
  const response = http.get(origin + path, {
    responseType: 'text', redirects: 0, timeout: '5s',
    tags: {phase:'preflight'},
  });
  if (response.status !== 200) throw new Error('Preflight HTTP status ' + response.status + ': ' + path);
  try { return response.json(); } catch (_) { throw new Error('Preflight invalid JSON: ' + path); }
}

function readiness() {
  const health = jsonGet('/health');
  const ready = jsonGet('/ready');
  // Even a dedicated project's production context MUST keep SMTP disabled.
  // The marker separately attests team/DB isolation; no real lead data allowed.
  if (health.service !== 'kai-prakriti-v15' || health.ok !== true || health.mailActive !== false
      || ready.ok !== true || ready.db !== 'ready') {
    throw new Error('Refusing load: healthy isolated app with mail OFF and database ready required.');
  }
}
export function setup() {
  const marker = jsonGet('/__kp_capacity_test.json');
  if (marker.approval !== approval || marker.origin !== origin || marker.testOnly !== true
      || marker.syntheticDataOnly !== true || marker.separateBillingTeam !== true
      || marker.mailDisabled !== true || marker.analyticsDisabled !== true
      || marker.maxApprovedVus !== peak || !Number.isInteger(marker.maxApprovedStaticRequests) || marker.maxApprovedStaticRequests < peak * 7) {
    throw new Error('Refusing load: staging marker does not attest approved stage and isolation.');
  }
  readiness();
  return { approvedOrigin: origin, peak };
}

const routes = ['/', '/academy', '/contact'];
export default function (data) {
  if (!data || data.approvedOrigin !== origin || data.peak !== peak) execution.test.abort('No approved staging preflight');
  if (execution.vu.iterationInScenario >= 7) {
    execution.test.abort('Unexpected iteration count; stop instead of exceeding budget envelope');
  }
  // Evenly distributed requests as VUs ramp; randomized 45–75 second think time.
  // One HTML document per interaction. No assets/forms/admin/GA4/mutations.
  const path = routes[(execution.vu.idInTest + execution.vu.iterationInScenario) % routes.length];
  const response = http.get(origin + path, {
    redirects: 0, timeout: '5s', tags: {phase:'load', route:path},
  });
  check(response, { 'HTTP 200': r => r.status === 200 }, {phase:'load'});
  if (response.status !== 200) {
    execution.test.abort('Unexpected status or timeout; stage stopped: ' + response.status);
  }
  sleep(45 + Math.random() * 30);
}

export function teardown() {
  readiness();
}
