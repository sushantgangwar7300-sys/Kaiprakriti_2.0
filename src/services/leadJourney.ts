import type { V15LeadJourneyInput } from './v15Api';

const KEY = 'kp-lead-journey-v1';
const CHOICE_KEY = 'kp-lead-journey-choice-v1';
export const JOURNEY_CHANGED = 'kp-lead-journey-change';
const MAX_AGE_MS = 30 * 60 * 1000;
const PATHS = new Set([
  '/', '/advisory', '/advisory/cbam', '/advisory/brsr', '/advisory/ghg-accounting',
  '/advisory/carbon-projects', '/advisory/esg-training', '/advisory/esg', '/academy',
  '/academy/cbam', '/insights', '/insights/cbam-buyer-request',
  '/insights/scope-3-purchases-freight', '/insights/workforce-reporting',
  '/insights/brsr-evidence', '/news', '/faqs', '/contact', '/about', '/privacy',
]);
const REFERRER_DOMAINS = [
  'google.com', 'google.co.in', 'google.co.uk', 'bing.com', 'duckduckgo.com',
  'linkedin.com', 'facebook.com', 'instagram.com', 'youtube.com', 'reddit.com',
  't.co', 'x.com', 'whatsapp.com', 'wa.me', 'chatgpt.com',
];
type JourneyState = Omit<V15LeadJourneyInput, 'durationMs'>;
type JourneyAction = NonNullable<JourneyState['actions']>[number];
export type JourneyConsent = 'unset' | 'declined' | 'active';

// Public, known routes only. Query strings and hash fragments are never retained.
function pathOnly(path: string): string | undefined {
  const clean = path.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/';
  return PATHS.has(clean) ? clean : undefined;
}

function detectDevice(): JourneyState['device'] {
  const nav = navigator as Navigator & { userAgentData?: { mobile?: boolean } };
  if (typeof nav.userAgentData?.mobile === 'boolean') {
    return nav.userAgentData.mobile ? 'mobile' : 'desktop';
  }
  const ua = nav.userAgent;
  // Only the coarse category is kept; never store or send the User-Agent.
  if (/Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(ua)) return 'mobile';
  if (/Windows NT|Macintosh|Linux|ChromeOS|CrOS/i.test(ua)) return 'desktop';
  return 'unknown';
}

function detectReferrer(): Pick<JourneyState, 'referrerKind' | 'referrerHost'> {
  if (!document.referrer) return { referrerKind: 'direct_or_unknown' };
  try {
    const ref = new URL(document.referrer);
    if (!['https:', 'http:'].includes(ref.protocol)) return { referrerKind: 'direct_or_unknown' };
    const hostname = ref.hostname.toLowerCase();
    if (hostname === location.hostname || hostname === 'kaiprakriti.com' ||
        hostname === 'www.kaiprakriti.com') return { referrerKind: 'internal' };
    // Recognized domains only, not full URL or arbitrary subdomain.
    const domain = REFERRER_DOMAINS.find(d => hostname === d || hostname.endsWith('.' + d));
    return { referrerKind: 'external', ...(domain ? { referrerHost: domain } : {}) };
  } catch {
    return { referrerKind: 'direct_or_unknown' };
  }
}

function getActive(now = Date.now()): JourneyState | undefined {
  try {
    if (sessionStorage.getItem(CHOICE_KEY) !== 'active') return undefined;
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return undefined;
    const state = JSON.parse(raw) as JourneyState;
    if (state.version !== 1 || state.consent !== true || !Number.isFinite(state.startedAt) ||
        now < state.startedAt || now - state.startedAt >= MAX_AGE_MS ||
        !Array.isArray(state.pages) || !state.pages.length || state.pages.length > 30 ||
        !PATHS.has(state.landingPath) || state.pages.some(p => !PATHS.has(p.path) || !Number.isFinite(p.at))) {
      sessionStorage.removeItem(KEY);
      sessionStorage.removeItem(CHOICE_KEY);
      return undefined;
    }
    return state;
  } catch { return undefined; }
}

export function getJourneyConsent(): JourneyConsent {
  if (getActive()) return 'active';
  try {
    return sessionStorage.getItem(CHOICE_KEY) === 'declined' ? 'declined' : 'unset';
  } catch { return 'unset'; }
}

function notify() { window.dispatchEvent(new Event(JOURNEY_CHANGED)); }

export function enableJourney(path: string): boolean {
  const clean = pathOnly(path);
  if (!clean) return false;
  const now = Date.now();
  try {
    const state: JourneyState = {
      version: 1, consent: true, device: detectDevice(), ...detectReferrer(),
      landingPath: clean, startedAt: now, pages: [{ path: clean, at: now }],
    };
    sessionStorage.setItem(KEY, JSON.stringify(state));
    sessionStorage.setItem(CHOICE_KEY, 'active');
    notify();
    return true;
  } catch {
    // Never record/upload journey if consent cannot be persisted for this session.
    try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(CHOICE_KEY); } catch {}
    return false;
  }
}

export function disableJourney(): void {
  try {
    sessionStorage.removeItem(KEY);
    sessionStorage.setItem(CHOICE_KEY, 'declined');
  } catch { /* storage may be disabled */ }
  notify();
}

export function recordJourneyPage(path: string): void {
  const clean = pathOnly(path);
  const now = Date.now();
  const state = getActive(now);
  if (!clean || !state || state.pages.at(-1)?.path === clean) return;
  try {
    const pages = [...state.pages, { path: clean, at: now }];
    // Preserve the consent starting page plus most recent 29 navigations.
    state.pages = pages.length > 30 ? [pages[0], ...pages.slice(-29)] : pages;
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch { /* telemetry must not prevent navigation */ }
}

/** Only meaningful same-origin public contact/academy link activations. No labels or form data are read. */
export function recordJourneyLink(path: string, href: string): void {
  const clean = pathOnly(path);
  const now = Date.now();
  const state = getActive(now);
  if (!clean || !state) return;
  try {
    const url = new URL(href, window.location.origin);
    if (url.origin !== window.location.origin) return;
    const target = pathOnly(url.pathname);
    if (target !== '/contact' && target !== '/academy' && target !== '/academy/cbam') return;
    const action: JourneyAction = {
      kind: target === '/contact' ? 'contact_cta' : 'academy_cta',
      path: clean, target, at: now,
    };
    state.actions = [...(state.actions || []), action].slice(-29);
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch { /* telemetry cannot interrupt navigation */ }
}

export function snapshotJourney(submissionPath: string): V15LeadJourneyInput | undefined {
  const path = pathOnly(submissionPath);
  if (!path) return undefined;
  recordJourneyPage(path);
  const now = Date.now();
  const state = getActive(now);
  if (!state || state.pages.at(-1)?.path !== path) return undefined;
  const submit: JourneyAction = { kind: 'form_submit', path, target: path, at: now };
  return { ...state, durationMs: now - state.startedAt, actions: [...(state.actions || []), submit].slice(-30) };
}