export interface V15LeadJourney {
  version: 1;
  device: 'mobile' | 'desktop' | 'unknown';
  country?: string;
  referrerKind: 'direct_or_unknown' | 'internal' | 'external';
  referrerHost?: string;
  landingPath: string;
  startedAt: number;
  durationMs: number;
  pages: { path: string; at: number }[];
  actions?: { kind: 'contact_cta' | 'academy_cta' | 'form_submit'; path: string; target: string; at: number }[];
}

export type V15LeadJourneyInput = Omit<V15LeadJourney, 'country'> & { consent: true };
export interface V15LeadPayload {
  name?: string;
  email: string;
  phone?: string;
  profession?: string;
  organisation?: string;
  message: string;
  category: 'advisory' | 'general' | 'academy';
  source: string;
  topic: 'cbam' | 'brsr' | 'ghg' | 'esg' | 'general';
  consent: true;
  website: string;
  request: string;
  journey?: V15LeadJourneyInput;
}

export interface V15LeadResponse {
  saved: boolean;
  deduplicated?: boolean;
  ref?: string;
}

export interface V15AdminLeadRow {
  id: string;
  created: number | string;
  category: string;
  topic: string;
  source: string;
  stage: 'new' | 'contacted' | 'qualified' | 'closed';
}

export interface V15AdminJobSummary {
  kind: string;
  recipient_slot: string;
  state: string;
  n: number | string;
}

export interface V15AdminListResponse {
  total: number | string;
  filteredTotal?: number | string;
  summary?: {
    breakdown: { dimension: string; label: string; n: number | string }[];
    daily: { day: number | string; n: number | string }[];
  };
  rows: V15AdminLeadRow[];
  jobs: V15AdminJobSummary[];
  details?: Record<string, V15AdminLeadDetail>;
}

export interface V15AdminLeadDetail {
  name: string;
  email: string;
  phone?: string;
  profession?: string;
  organisation?: string;
  message?: string;
  journey?: V15LeadJourney;
}

let cachedCsrf: string | null = null;
export const V15_OPERATOR_RECHECK = 'kai:operator-session-recheck';
const operatorRole = (role?: string) => role === 'admin' || role === 'adviser';
function notifyOperatorAuthFailure(path: string) {
  if (typeof window !== 'undefined' && window.location.pathname === '/admin' &&
      ['list','detail','follow','delete','analytics','analytics/connect/start','analytics/disconnect'].includes(path)) {
    window.dispatchEvent(new Event(V15_OPERATOR_RECHECK));
  }
}

async function getSession(forceRefresh = false): Promise<{ csrf: string; role?: string }> {
  if (cachedCsrf && !forceRefresh) return { csrf: cachedCsrf };
  const r = await fetch('/api/v1/session', {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
  });
  if (!r.ok) {
    throw new Error('Unable to establish a secure session. Please refresh and try again.');
  }
  const data = (await r.json()) as { csrf?: string; role?: string };
  if (!data.csrf) {
    throw new Error('Security token unavailable. Please refresh and try again.');
  }
  cachedCsrf = data.csrf;
  return { csrf: data.csrf, role: data.role };
}

async function postV15<T>(path: string, body: unknown): Promise<T> {
  let { csrf } = await getSession(false);
  let r = await fetch(`/api/v1/${path}`, {
    method: 'POST',
    credentials: 'same-origin',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF': csrf,
    },
    body: JSON.stringify(body),
  });

  if (r.status === 403) {
    ({ csrf } = await getSession(true));
    r = await fetch(`/api/v1/${path}`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF': csrf,
      },
      body: JSON.stringify(body),
    });
  }

  if (r.status === 429) {
    throw new Error('Too many attempts. Please wait a few minutes before trying again.');
  }
  if (r.status === 401 || r.status === 403) {
    notifyOperatorAuthFailure(path);
    throw new Error('Authentication required. Please sign in with an operator account.');
  }
  if (!r.ok) {
    throw new Error('Request failed. Please check your input and try again.');
  }
  return (await r.json()) as T;
}

export async function submitV15Lead(payload: V15LeadPayload): Promise<V15LeadResponse> {
  const result = await postV15<V15LeadResponse>('lead', payload);
  if (!result.saved) {
    throw new Error('Submission was not confirmed. Please try again.');
  }
  return result;
}

export async function checkAdminSessionV15(): Promise<boolean> {
  const session = await getSession(true);
  return operatorRole(session.role);
}

export async function adminLoginV15(login: string, password: string): Promise<{ role?: string }> {
  const res = await postV15<{ csrf?: string; role?: string }>('login', { login, password, operator: true });
  if (!operatorRole(res.role)) throw new Error('An authorized operator account is required.');
  if (res.csrf) cachedCsrf = res.csrf;
  return { role: res.role };
}

export async function adminLogoutV15(): Promise<void> {
  try {
    await postV15('logout', {});
  } finally {
    cachedCsrf = null;
  }
}

export async function fetchV15Leads(
  filters: { category?: string; stage?: string; topic?: string; offset?: number; reveal?: boolean } = {},
): Promise<V15AdminListResponse> {
  return postV15<V15AdminListResponse>('list', {
    category: filters.category || '',
    stage: filters.stage || '',
    topic: filters.topic || '',
    offset: filters.offset || 0,
    reveal: Boolean(filters.reveal),
  });
}

export async function fetchV15LeadDetail(id: string): Promise<V15AdminLeadDetail> {
  return postV15<V15AdminLeadDetail>('detail', { id });
}

export async function followV15Lead(
  id: string,
  stage: 'new' | 'contacted' | 'qualified' | 'closed',
): Promise<void> {
  await postV15('follow', { id, stage });
}

export async function deleteV15Lead(id: string): Promise<void> {
  await postV15('delete', { id });
}

export type AnalyticsRange = '7d' | '30d' | '365d' | 'ytd' | 'custom';
export type AnalyticsCustomDates = { startDate: string; endDate: string };

export interface V15AnalyticsResponse {
  status: 'ok' | 'unconfigured' | 'disconnected' | 'upstream_error';
  isEmpty?: boolean;
  code?: string;
  propertyId: string;
  measurementId: string;
  range?: AnalyticsRange;
  dateRange?: AnalyticsCustomDates & { days: number; timeZone: string };
  dateLabel?: string;
  refreshedAt?: string;
  realtime?: {
    activeUsers: number;
    screenPageViews: number;
    countries: { country: string; activeUsers: number; screenPageViews: number }[];
  };
  aggregate?: {
    totalUsers: number;
    sessions: number;
    screenPageViews: number;
    avgEngagementSeconds: number;
    engagementRate: number;
    topPaths: { path: string; screenPageViews: number; totalUsers: number }[];
    channels: { channel: string; sessions: number; totalUsers: number }[];
  };
}

export async function fetchV15Analytics(range: AnalyticsRange = '7d', dates?: AnalyticsCustomDates): Promise<V15AnalyticsResponse> {
  const params = new URLSearchParams({ range });
  if (range === 'custom' && dates) {
    params.set('startDate', dates.startDate);
    params.set('endDate', dates.endDate);
  }
  const r = await fetch('/api/v1/analytics?' + params.toString(), {
    method: 'GET',
    credentials: 'same-origin',
    cache: 'no-store',
  });

  if (r.status === 401 || r.status === 403) {
    notifyOperatorAuthFailure('analytics');
    throw Object.assign(new Error('Operator authentication required to view GA4 analytics.'), { code: 'UNAUTHORIZED' });
  }

  const data = (await r.json().catch(() => null)) as V15AnalyticsResponse | null;
  if (r.status === 502 && data?.status === 'upstream_error') {
    return data;
  }
  if (r.status === 400) {
    throw Object.assign(new Error('Invalid reporting dates. Choose up to 366 inclusive days ending no later than today in India.'), { code: 'INVALID_RANGE' });
  }
  if (!r.ok || !data) {
    throw Object.assign(new Error('Unable to load GA4 analytics.'), { code: 'UPSTREAM_ERROR' });
  }
  return data;
}

export async function startGa4ConnectV15(): Promise<string> {
  const res = await postV15<{ authUrl: string }>('analytics/connect/start', {});
  if (!res.authUrl) {
    throw new Error('Unable to start Google Analytics authorization.');
  }
  return res.authUrl;
}

export async function disconnectGa4V15(): Promise<void> {
  await postV15('analytics/disconnect', {});
}
