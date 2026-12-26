import React, { useCallback, useEffect, useState } from 'react';
import {
  disconnectGa4V15,
  fetchV15Analytics,
  startGa4ConnectV15,
  V15AnalyticsResponse,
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

export const V15AnalyticsPanel: React.FC = () => {
  const [range, setRange] = useState<'7d' | '30d'>('7d');
  const [data, setData] = useState<V15AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState(false);
  const [authError, setAuthError] = useState('');
  const [fetchError, setFetchError] = useState('');
  const [oauthNotice, setOauthNotice] = useState('');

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

  const load = useCallback(async (selectedRange: '7d' | '30d') => {
    setLoading(true);
    setAuthError('');
    setFetchError('');
    try {
      const res = await fetchV15Analytics(selectedRange);
      setData(res);
    } catch (err: any) {
      if (err?.code === 'UNAUTHORIZED') {
        setAuthError(err.message);
      } else {
        setFetchError(err instanceof Error ? err.message : 'Unable to reach analytics endpoint.');
      }
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(range);
  }, [load, range]);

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
    try {
      await disconnectGa4V15();
      setOauthNotice('Google Analytics 4 disconnected.');
      await load(range);
    } catch (err) {
      setFetchError(err instanceof Error ? err.message : 'Unable to disconnect GA4.');
    } finally {
      setBusyAction(false);
    }
  };

  const formatDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${String(s).padStart(2, '0')}s`;
  };

  return (
    <div data-testid="v15-analytics-panel" className="space-y-6 animate-in fade-in duration-200">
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
            {data?.dateLabel || (range === '30d' ? 'Last 30 days' : 'Last 7 days')}
            {data?.refreshedAt ? ` • Refreshed ${new Date(data.refreshedAt).toLocaleString()}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex p-1 rounded-xl border border-[#E7E3DC] bg-[#FAF8F5] text-xs">
            <button
              type="button"
              onClick={() => setRange('7d')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                range === '7d' ? 'bg-[#264143] text-white' : 'text-[#264143]/75 hover:text-[#264143]'
              }`}
            >
              7 days
            </button>
            <button
              type="button"
              onClick={() => setRange('30d')}
              className={`px-3 py-1.5 rounded-lg font-semibold ${
                range === '30d' ? 'bg-[#264143] text-white' : 'text-[#264143]/75 hover:text-[#264143]'
              }`}
            >
              30 days
            </button>
          </div>

          <button
            type="button"
            onClick={() => void load(range)}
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

          {/* Channels, Top Paths & Realtime Countries */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="p-5 rounded-3xl border border-[#E7E3DC] bg-white shadow-2xs space-y-3">
              <h3 className="font-serif font-bold text-sm text-[#264143]">Traffic Channels</h3>
              {data.aggregate.channels.length === 0 ? (
                <p className="text-xs text-[#264143]/60">No channel data for this range.</p>
              ) : (
                <div className="divide-y divide-[#E7E3DC] text-xs">
                  {data.aggregate.channels.map((c) => (
                    <div key={c.channel} className="py-2 flex items-center justify-between gap-2">
                      <span className="font-medium text-[#264143]">{c.channel}</span>
                      <span className="font-mono text-[#264143]/80">
                        {c.sessions.toLocaleString()} sessions · {c.totalUsers.toLocaleString()} users
                      </span>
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
                    <div key={p.path} className="py-2 flex items-center justify-between gap-2">
                      <span className="font-mono text-[#264143] truncate">{p.path}</span>
                      <span className="font-mono text-[#264143]/80 shrink-0">
                        {p.screenPageViews.toLocaleString()} views
                      </span>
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
                    <div key={c.country} className="py-2 flex items-center justify-between gap-2">
                      <span className="font-medium text-[#264143]">{c.country}</span>
                      <span className="font-mono text-[#264143]/80">
                        {c.activeUsers.toLocaleString()} active · {c.screenPageViews.toLocaleString()} views
                      </span>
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
