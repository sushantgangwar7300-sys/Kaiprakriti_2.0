import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  disconnectGa4V15,
  fetchV15Analytics,
  startGa4ConnectV15,
  type AnalyticsRange,
  type AnalyticsCustomDates,
} from '../services/v15Api';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Globe,
  Link2,
  LogOut,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';

import { V15Ga4Visuals, Ga4RankBar, type VisualAnalyticsResponse } from './V15Ga4Visuals';
import { V15Ga4BusinessIntelligence } from './V15Ga4BusinessIntelligence';

const GA4_NOTICE_MESSAGES: Record<string, string> = {
  connected: 'Google Analytics 4 (Property 554638120) connected with read-only access.',
  denied: 'Google Analytics authorization was cancelled or denied.',
  invalid_state: 'OAuth state expired or did not match your active admin session. Please try connecting again.',
  insufficient_scope: 'Read-only analytics scope (analytics.readonly) was not granted.',
  missing_refresh_token: 'Google did not return an offline refresh token. Please reconnect and approve access.',
  no_property_access: 'The signed-in Google account does not have read access to GA4 Property 554638120.',
  unconfigured: 'GA4 OAuth client credentials are not configured on the server.',
  error: 'Unable to complete Google Analytics connection. Please try again.',
};

const rangeChoices: { id: AnalyticsRange; label: string }[] = [
  { id: '7d', label: '7 days' },
  { id: '30d', label: '30 days' },
  { id: '365d', label: '365 days' },
  { id: 'ytd', label: 'Current year' },
  { id: 'custom', label: 'Custom' },
];
const indiaToday = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(v => [v.type, v.value]));
  return p.year + '-' + p.month + '-' + p.day;
};
const validCustomDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value + 'T00:00:00Z')) && new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
const customDays = (start: string, end: string) => (Date.parse(end + 'T00:00:00Z') - Date.parse(start + 'T00:00:00Z')) / 86400000 + 1;

export const V15AnalyticsPanel: React.FC = () => {
  const [range, setRange] = useState<AnalyticsRange>('7d');
  const [appliedDates, setAppliedDates] = useState<AnalyticsCustomDates | undefined>();
  const [customOpen, setCustomOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(indiaToday);
  const [draftEnd, setDraftEnd] = useState(indiaToday);
  const [customError, setCustomError] = useState('');
  const [data, setData] = useState<VisualAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);
  const [authError, setAuthError] = useState('');
  const [fetchError, setFetchError] = useState('');
  const [oauthNotice, setOauthNotice] = useState('');
  const requestVersion = useRef(0);
  const loadingRange = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const ga4Status = params.get('ga4');
    if (ga4Status) {
      setOauthNotice(GA4_NOTICE_MESSAGES[ga4Status] || GA4_NOTICE_MESSAGES.error);
      params.delete('ga4');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`;
      window.history.replaceState({}, '', nextUrl);
    }
  }, []);

  const load = useCallback(async (selectedRange: AnalyticsRange, dates?: AnalyticsCustomDates) => {
    const requestKey = selectedRange + (selectedRange === 'custom' && dates ? ':' + dates.startDate + ':' + dates.endDate : '');
    if (loadingRange.current === requestKey) return;
    const version = ++requestVersion.current;
    loadingRange.current = requestKey;
    setLoading(true);
    setAuthError('');
    setFetchError('');
    try {
      const res: VisualAnalyticsResponse = await fetchV15Analytics(selectedRange, dates);
      if (version === requestVersion.current) setData(res);
    } catch (err: any) {
      if (version !== requestVersion.current) return;
      if (err?.code === 'UNAUTHORIZED') {
        setAuthError(err.message);
      } else {
        setFetchError(err instanceof Error ? err.message : 'Unable to reach analytics endpoint.');
      }
      setData(null);
    } finally {
      if (version === requestVersion.current) {
        loadingRange.current = null;
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void load(range, appliedDates);
  }, [load, range, appliedDates]);

  // Automatic polling only while the dashboard is visible and connected.
  // Cached aggregate data is fetched from Google at most once every ten minutes per server instance.
  useEffect(() => {
    if (data?.status !== 'ok' || busyAction) return;
    const tick = () => {
      if (document.visibilityState === 'visible') void load(range, appliedDates);
    };
    const timer = window.setInterval(tick, 60_000);
    return () => window.clearInterval(timer);
  }, [data?.status, busyAction, load, range, appliedDates]);

  const handleConnect = async () => {
    setBusyAction(true);
    setFetchError('');
    try {
      const authUrl = await startGa4ConnectV15();
      window.location.assign(authUrl);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Unable to start GA4 OAuth flow.');
      setBusyAction(false);
    }
  };

  const handleDisconnect = async () => {
    setBusyAction(true);
    setFetchError('');
    ++requestVersion.current;
    loadingRange.current = null;
    setLoading(false);
    try {
      await disconnectGa4V15();
      setOauthNotice('Google Analytics 4 disconnected.');
      await load(range, appliedDates);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Unable to disconnect GA4.');
    } finally {
      setBusyAction(false);
    }
  };

  const chooseRange = (next: AnalyticsRange) => {
    if (next === 'custom') {
      setCustomError('');
      setCustomOpen(true);
      return;
    }
    setCustomOpen(false);
    setCustomError('');
    setRange(next);
    setAppliedDates(undefined);
  };

  const applyCustom = () => {
    const days = customDays(draftStart, draftEnd);
    if (!validCustomDate(draftStart) || !validCustomDate(draftEnd) || !Number.isFinite(days) || days < 1 || days > 366 || draftEnd > indiaToday()) {
      setCustomError('Choose valid start and end dates, up to 366 inclusive days, ending no later than today (India).');
      return;
    }
    setCustomError('');
    setAppliedDates({ startDate: draftStart, endDate: draftEnd });
    setRange('custom');
    setCustomOpen(false);
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${String(s).padStart(2, '0')}s`;
  };

  return (
    <div data-testid="v15-analytics-panel" className="space-y-6 animate-in fade-in duration-200">
      <div className="relative overflow-hidden rounded-3xl bg-[#264143] text-white p-5 sm:p-8" aria-label="Website analytics overview">
        <div aria-hidden="true" className="absolute -top-28 -right-20 w-96 h-96 rounded-full bg-[#3E6B48] opacity-45 blur-3xl pointer-events-none" />
        <div className="relative flex flex-wrap justify-between items-end gap-4">
          <div>
            <p className="text-xs uppercase tracking-widest font-semibold text-[#C3D6BD]">Kai Prakriti | Analytics</p>
            <h2 className="font-serif text-2xl sm:text-4xl font-bold mt-2">Website performance</h2>
            <p className="text-sm text-white/80 mt-2 max-w-xl">Live activity and traffic trends from your connected Google Analytics property.</p>
          </div>
          {data?.status === 'ok' && <span className="rounded-full bg-white/10 border border-white/20 px-3 py-2 text-xs flex items-center gap-2"><span className="h-2 w-2 bg-[#BCE6A1] rounded-full" /> Read-only connection active</span>}
        </div>
      </div>
      {/* Header & Controls */}
      <div className="p-4 sm:p-5 rounded-3xl border border-[#E7E3DC] bg-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Activity className="w-4 h-4 text-[#3E6B48]" />
            <span className="font-serif font-bold text-sm sm:text-base text-[#264143]">
              Google Analytics 4 (Property {data?.propertyId || '554638120'})
            </span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-[#FAF8F5] border border-[#E7E3DC] text-[#264143]/80">
              {data?.measurementId || 'G-KKZN6CKBR3'}
            </span>
          </div>
          <p className="text-xs text-[#264143]/70">
            {data?.dateLabel || rangeChoices.find(choice => choice.id === range)?.label}
            {loading ? ' (updating...)' : ''}
          </p>
          {data?.status === 'ok' && (
            <p className="text-[11px] text-[#657675] leading-relaxed">
              {data.realtime?.fetchedAt && 'Realtime fetched ' + new Date(data.realtime.fetchedAt).toLocaleTimeString()}
              {data.aggregate?.fetchedAt && ' | Daily report fetched ' + new Date(data.aggregate.fetchedAt).toLocaleTimeString()}
              {' | Visible dashboard refreshes every minute; historical data is cached for 10 minutes.'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap p-1 gap-1 rounded-xl border border-[#E7E3DC] bg-[#FAF8F5] text-xs" role="group" aria-label="Historical report date range">
            {rangeChoices.map(choice => (
              <button type="button" key={choice.id} onClick={() => chooseRange(choice.id)} aria-pressed={range === choice.id} aria-expanded={choice.id === 'custom' ? customOpen : undefined} disabled={busyAction} className={'px-3 py-1.5 rounded-lg font-semibold ' + (range === choice.id ? 'bg-[#264143] text-white' : 'text-[#264143]/75 hover:text-[#264143]')}>
                {choice.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void load(range, appliedDates)}
            disabled={loading || busyAction}
            className="px-3 py-2 rounded-xl border border-[#E7E3DC] bg-white hover:bg-[#FAF8F5] text-xs font-semibold text-[#264143] inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {data?.status === 'ok' && (
            <button
              type="button"
              onClick={() => void handleDisconnect()}
              disabled={busyAction}
              className="px-3 py-2 rounded-xl border border-[#E7E3DC] bg-white hover:bg-red-50 hover:border-red-200 text-xs font-semibold text-[#264143] hover:text-red-700 inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Disconnect</span>
            </button>
          )}
        </div>
      </div>

      {customOpen && (
        <form className="p-4 sm:p-5 rounded-3xl border border-[#E7E3DC] bg-white shadow-sm space-y-3" onSubmit={event => { event.preventDefault(); applyCustom(); }}>
          <div>
            <h3 className="font-serif text-base font-bold text-[#264143]">Custom reporting period</h3>
            <p className="text-xs text-[#657675] mt-1">Choose up to 366 inclusive days. Dates use India time (Asia/Kolkata); the 30-minute realtime report stays unchanged.</p>
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:items-end">
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#264143] min-w-0">
              Start date
              <input type="date" required value={draftStart} max={indiaToday()} onChange={e => setDraftStart(e.target.value)} className="rounded-xl border border-[#E7E3DC] p-2.5 text-sm min-w-0" />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-[#264143] min-w-0">
              End date
              <input type="date" required value={draftEnd} min={draftStart || undefined} max={indiaToday()} onChange={e => setDraftEnd(e.target.value)} className="rounded-xl border border-[#E7E3DC] p-2.5 text-sm min-w-0" />
            </label>
            <div className="flex gap-2">
              <button type="submit" disabled={busyAction} className="px-4 py-2.5 rounded-xl bg-[#264143] text-white font-semibold text-xs">Apply dates</button>
              <button type="button" onClick={() => setCustomOpen(false)} className="px-4 py-2.5 rounded-xl border border-[#E7E3DC] text-[#264143] font-semibold text-xs">Cancel</button>
            </div>
          </div>
          {customError && <p role="alert" className="text-xs text-red-700">{customError}</p>}
        </form>
      )}

      {oauthNotice && (
        <div role="status" className="p-4 rounded-2xl border border-[#3E6B48]/25 bg-[#3E6B48]/10 text-xs text-[#264143]">
          {oauthNotice}
        </div>
      )}

      {/* Distinct Error / Unconfigured / Disconnected / Loading States */}
      {loading && !data && (
        <div role="status" className="p-6 rounded-3xl border border-[#E7E3DC] bg-white text-xs text-[#264143]/70">
          Loading GA4 analytics from server…
        </div>
      )}

      {authError && (
        <div role="alert" className="p-5 rounded-3xl border border-amber-200 bg-amber-50 text-amber-900 text-xs space-y-1">
          <strong className="flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Operator Authorization Required</span>
          </strong>
          <p>{authError}</p>
        </div>
      )}

      {fetchError && (
        <div role="alert" className="p-5 rounded-3xl border border-red-200 bg-red-50 text-red-900 text-xs space-y-1">
          <strong className="flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Analytics Request Failed</span>
          </strong>
          <p>{fetchError}</p>
        </div>
      )}

      {data?.status === 'unconfigured' && (
        <div role="status" className="p-5 rounded-3xl border border-[#E7E3DC] bg-white text-xs text-[#264143] space-y-2">
          <strong className="font-serif text-sm block">GA4 Reporting Not Configured on Server</strong>
          <p className="text-[#264143]/75">
            Set server-only Netlify Function environment variables <code>GA4_OAUTH_CLIENT_ID</code>,{' '}
            <code>GA4_OAUTH_CLIENT_SECRET</code>, and <code>GA4_PROPERTY_ID</code> (554638120) for the read-only
            internal OAuth client.
          </p>
        </div>
      )}

      {data?.status === 'disconnected' && (
        <div role="status" className="p-5 rounded-3xl border border-[#E7E3DC] bg-white text-xs text-[#264143] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <strong className="font-serif text-sm block">Connect Google Analytics 4 (Read-Only)</strong>
            <p className="text-[#264143]/75">
              Authorize read-only access (<code>analytics.readonly</code>) for Property <code>554638120</code>. The
              offline refresh token is encrypted at rest in PostgreSQL.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleConnect()}
            disabled={busyAction}
            className="px-4 py-2.5 rounded-xl bg-[#264143] hover:bg-black text-white text-xs font-semibold inline-flex items-center gap-2 shrink-0 disabled:opacity-50"
          >
            <Link2 className="w-4 h-4" />
            <span>{busyAction ? 'Redirecting…' : 'Connect Google Analytics'}</span>
          </button>
        </div>
      )}

      {data?.status === 'upstream_error' && (
        <div role="alert" className="p-5 rounded-3xl border border-red-200 bg-red-50 text-red-900 text-xs space-y-1">
          <strong className="flex items-center gap-1.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>GA4 Upstream Error ({data.code || 'GA_ERROR'})</span>
          </strong>
          <p>
            Google Analytics Data API did not return a valid report. Verify read-only Viewer permissions on property{' '}
            {data.propertyId} or reconnect OAuth.
          </p>
        </div>
      )}

      {/* Valid GA4 Response (Empty or Populated) */}
      {data?.status === 'ok' && data.realtime && data.aggregate && (
        <>
          {data.isEmpty && (
            <div role="status" className="p-4 rounded-2xl border border-[#E7E3DC] bg-[#FAF8F5] text-xs text-[#264143]/80">
              GA4 returned zero recorded events for {data.dateLabel}.
            </div>
          )}

          {/* Realtime + Aggregate KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-3xl border border-[#3E6B48]/25 bg-white shadow-2xs space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#3E6B48]">
                Active Users (Last 30m)
              </div>
              <div className="font-serif text-3xl font-bold text-[#264143]">
                {data.realtime.activeUsers.toLocaleString()}
              </div>
              <div className="text-[11px] text-[#264143]/65">
                {data.realtime.screenPageViews.toLocaleString()} realtime views
              </div>
            </div>

            <div className="p-5 rounded-3xl border border-[#E7E3DC] bg-white shadow-2xs space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#264143]/60 flex items-center justify-between">
                <span>Total Users</span>
                <Users className="w-4 h-4 text-[#3E6B48]" />
              </div>
              <div className="font-serif text-3xl font-bold text-[#264143]">
                {data.aggregate.totalUsers.toLocaleString()}
              </div>
              <div className="text-[11px] text-[#264143]/65">{data.dateLabel}</div>
            </div>

            <div className="p-5 rounded-3xl border border-[#E7E3DC] bg-white shadow-2xs space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#264143]/60 flex items-center justify-between">
                <span>Sessions &amp; Views</span>
                <BarChart3 className="w-4 h-4 text-[#D96846]" />
              </div>
              <div className="font-serif text-3xl font-bold text-[#264143]">
                {data.aggregate.screenPageViews.toLocaleString()}
              </div>
              <div className="text-[11px] text-[#264143]/65">
                {data.aggregate.sessions.toLocaleString()} sessions
              </div>
            </div>

            <div className="p-5 rounded-3xl border border-[#E7E3DC] bg-white shadow-2xs space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#264143]/60 flex items-center justify-between">
                <span>Avg Engagement</span>
                <TrendingUp className="w-4 h-4 text-[#3E6B48]" />
              </div>
              <div className="font-serif text-3xl font-bold text-[#264143]">
                {formatDuration(data.aggregate.avgEngagementSeconds)}
              </div>
              <div className="text-[11px] text-[#264143]/65">
                Engagement rate {(data.aggregate.engagementRate * 100).toFixed(1)}%
              </div>
            </div>
          </div>

          <V15Ga4Visuals data={data} />

          <section className="rounded-3xl border border-[#E7E3DC] bg-white shadow-sm p-4 sm:p-6 space-y-4" data-testid="ga4-historical-countries">
            <header className="flex flex-wrap justify-between items-start gap-3">
              <div>
                <p className="flex items-center gap-2 text-xs text-[#3E6B48] font-semibold uppercase tracking-wider"><Globe className="w-4 h-4" /> Audience geography</p>
                <h3 className="font-serif font-bold text-xl text-[#264143] mt-1">Historical visitors by country</h3>
                <p className="text-xs text-[#657675] mt-1">{data.dateLabel} | Ranked by unique users</p>
              </div>
              <div className="rounded-xl bg-[#FAF8F5] border border-[#E7E3DC] px-3 py-2 text-xs text-[#264143]">Google Analytics</div>
            </header>

            {!data.aggregate.historicalCountries ? (
              <p role="status" className="py-8 text-center text-sm text-[#657675]">Historical country report is unavailable. Other reports remain available.</p>
            ) : <>
              {(data.aggregate.historicalCountries.subjectToThresholding || data.aggregate.historicalCountries.dataLossFromOtherRow || data.aggregate.historicalCountries.sampled) && (
                <p role="status" className="text-xs text-[#856A33] bg-amber-50 rounded-xl border border-amber-200 p-3">
                  Google has flagged privacy thresholding, grouped categories, or sampling for this report. Only the reported counts are shown; missing countries are not inferred.
                </p>
              )}
              {data.aggregate.historicalCountries.rows.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#657675]">Google returned no country rows for this period.</p>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap justify-between gap-2 items-center text-xs text-[#657675]">
                    <span>Showing {data.aggregate.historicalCountries.rows.length} of {data.aggregate.historicalCountries.rowCount} reported rows</span>
                    <span>Bar length relative to the largest reported country count</span>
                  </div>
                  <ol className="divide-y divide-[#E7E3DC] text-sm" aria-label="Historical countries ranked by users">
                    {data.aggregate.historicalCountries.rows.map((country, i) => (
                      <li key={country.country + ':' + i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 py-3">
                        <span className="text-xs text-[#657675] font-mono pt-1">{i + 1}</span>
                        <div className="min-w-0 space-y-2">
                          <div className="flex flex-wrap justify-between gap-2 items-baseline">
                            <span className="font-semibold text-[#264143] break-words">
                              {country.country === '(not set)' || country.country.toLowerCase() === 'unknown' ? 'Country unavailable (not set)' : country.country === '(other)' ? 'Other (grouped by Google)' : country.country}
                            </span>
                            <span className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#657675] tabular-nums">
                              <span><strong className="text-[#264143] text-sm">{country.totalUsers.toLocaleString()}</strong> users</span>
                              <span><strong className="text-[#264143] text-sm">{country.screenPageViews.toLocaleString()}</strong> views</span>
                            </span>
                          </div>
                          <Ga4RankBar value={country.totalUsers} maximum={Math.max(1, ...data.aggregate!.historicalCountries!.rows.map(v => v.totalUsers))} />
                        </div>
                      </li>
                    ))}
                  </ol>
                  <p className="text-[11px] leading-relaxed text-[#657675]">A user may visit from more than one country, so country counts are not summed into the overall unique user total. Today's data may be incomplete. This report is separate from the rolling 30-minute country view below.</p>
                </div>
              )}
            </>}
          </section>

          <V15Ga4BusinessIntelligence business={data.aggregate.business} dateLabel={data.dateLabel} />

          {/* Channels, Top Paths & Realtime Countries */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="p-5 rounded-3xl border border-[#E7E3DC] bg-white shadow-2xs space-y-3">
              <h3 className="font-serif font-bold text-sm text-[#264143]">Traffic Channels</h3>
              {data.aggregate.channels.length === 0 ? (
                <p className="text-xs text-[#264143]/60">No channel data for this range.</p>
              ) : (
                <div className="divide-y divide-[#E7E3DC] text-xs">
                  {data.aggregate.channels.map((c) => (
                    <div key={c.channel} className="py-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-[#264143]">{c.channel}</span>
                      <span className="font-mono text-[#264143]/80">
                        {c.sessions.toLocaleString()} sessions · {c.totalUsers.toLocaleString()} users
                      </span>
                      </div>
                      <Ga4RankBar value={c.sessions} maximum={Math.max(1, ...data.aggregate!.channels.map(v => v.sessions))} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-5 rounded-3xl border border-[#E7E3DC] bg-white shadow-2xs space-y-3">
              <h3 className="font-serif font-bold text-sm text-[#264143]">Top Page Paths</h3>
              {data.aggregate.topPaths.length === 0 ? (
                <p className="text-xs text-[#264143]/60">No page path data for this range.</p>
              ) : (
                <div className="divide-y divide-[#E7E3DC] text-xs">
                  {data.aggregate.topPaths.map((p) => (
                    <div key={p.path} className="py-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[#264143] truncate">{p.path}</span>
                      <span className="font-mono text-[#264143]/80 shrink-0">
                        {p.screenPageViews.toLocaleString()} views
                      </span>
                      </div>
                      <Ga4RankBar value={p.screenPageViews} maximum={Math.max(1, ...data.aggregate!.topPaths.map(v => v.screenPageViews))} tint="#D96846" />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-5 rounded-3xl border border-[#E7E3DC] bg-white shadow-2xs space-y-3">
              <h3 className="font-serif font-bold text-sm text-[#264143] flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-[#3E6B48]" />
                <span>Realtime Countries (30m)</span>
              </h3>
              {data.realtime.countries.length === 0 ? (
                <p className="text-xs text-[#264143]/60">No active visitors in the last 30 minutes.</p>
              ) : (
                <div className="divide-y divide-[#E7E3DC] text-xs">
                  {data.realtime.countries.map((c) => (
                    <div key={c.country} className="py-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-[#264143]">{c.country}</span>
                      <span className="font-mono text-[#264143]/80">
                        {c.activeUsers.toLocaleString()} active · {c.screenPageViews.toLocaleString()} views
                      </span>
                      </div>
                      <Ga4RankBar value={c.activeUsers} maximum={Math.max(1, ...data.realtime!.countries.map(v => v.activeUsers))} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
