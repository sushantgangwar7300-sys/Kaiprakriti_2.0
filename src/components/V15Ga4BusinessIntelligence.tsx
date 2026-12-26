import React, { useState } from 'react';
import { Activity, BarChart3, Compass, Gauge, Monitor, Users } from 'lucide-react';

type Metric = 'activeUsers' | 'totalUsers' | 'newUsers' | 'sessions' | 'engagedSessions' | 'engagementRate' | 'eventCount' | 'keyEvents';
type ReportRow = { label: string; metrics: Partial<Record<Metric, number>> };
type Report = {
  status: 'ok' | 'empty' | 'limited' | 'unavailable';
  rows: ReportRow[];
  rowCount: number | null;
  flags: string[];
};
export type Ga4BusinessReport = {
  devices: Report;
  acquisition: Report;
  landingPages: Report;
  events: Report;
  technology: Report;
};
export type Ga4BusinessReports = Ga4BusinessReport;
type ReportKey = keyof Ga4BusinessReport;
type View = 'snapshot' | ReportKey;
type Column = { key: Metric; label: string };
type Definition = { key: ReportKey; nav: string; title: string; description: string; icon: React.ElementType; columns: Column[] };

const definitions: Definition[] = [
  { key: 'devices', nav: 'Audience', title: 'Audience by device', description: 'Active, total and first-time users reported for each device category.', icon: Users, columns: [
    { key: 'activeUsers', label: 'Active users' }, { key: 'totalUsers', label: 'Total users' }, { key: 'newUsers', label: 'New users' },
  ] },
  { key: 'acquisition', nav: 'Acquisition', title: 'Traffic source / medium', description: 'Session-level attribution of where visitors arrived from.', icon: Compass, columns: [
    { key: 'sessions', label: 'Sessions' }, { key: 'totalUsers', label: 'Total users' },
  ] },
  { key: 'landingPages', nav: 'Engagement', title: 'Landing page performance', description: 'First page in a session, with engagement observed for those sessions.', icon: BarChart3, columns: [
    { key: 'sessions', label: 'Sessions' }, { key: 'engagedSessions', label: 'Engaged' }, { key: 'engagementRate', label: 'Engagement rate' },
  ] },
  { key: 'events', nav: 'Key events', title: 'Events and business objectives', description: 'Observed events and GA4-designated key events. Key events are not necessarily leads, sales or revenue.', icon: Activity, columns: [
    { key: 'eventCount', label: 'Events' }, { key: 'keyEvents', label: 'Key events' },
  ] },
  { key: 'technology', nav: 'Technology', title: 'Operating systems', description: 'Operating systems used to visit the property, ranked by active users.', icon: Monitor, columns: [
    { key: 'activeUsers', label: 'Active users' }, { key: 'totalUsers', label: 'Total users' },
  ] },
];

const intFormat = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const pctFormat = new Intl.NumberFormat('en-IN', { style: 'percent', maximumFractionDigits: 1 });
const number = (value?: number, metric?: Metric) => typeof value === 'number' && Number.isFinite(value)
  ? metric === 'engagementRate' ? pctFormat.format(value) : intFormat.format(value)
  : '—';
const displayLabel = (value: string) => value === '(not set)' ? 'Unknown (not set)' : value === '(other)' ? 'Other (grouped)' : value;
const dataFlags: Record<string, string> = {
  privacyThreshold: 'Google applied privacy thresholds; some rows may be omitted.',
  otherRow: 'Google groups some dimensions into an Other row.',
  sampled: 'Google sampled this report; values may be estimates.',
  truncated: 'Google reports truncation for this date range.',
  incompleteRows: 'Some incomplete rows could not be displayed.',
};
const blank: Report = { status: 'unavailable', rows: [], rowCount: null, flags: [] };
const hasRows = (report: Report) => (report.status === 'ok' || report.status === 'limited') && report.rows.length > 0;

const ReportCard: React.FC<{ definition: Definition; report: Report }> = ({ definition, report }) => {
  const Icon = definition.icon;
  const main = definition.columns[0];
  const max = Math.max(1, ...report.rows.map(row => row.metrics[main.key] ?? 0));
  return (
    <article className="min-w-0 rounded-2xl border border-[#E7E3DC] bg-white p-4 sm:p-5" aria-label={definition.title}>
      <header className="flex items-start gap-3 border-b border-[#E7E3DC] pb-3">
        <span className="rounded-xl bg-[#EEF3EC] p-2.5 text-[#3E6B48] shrink-0"><Icon className="h-5 w-5" aria-hidden="true" /></span>
        <div className="min-w-0"><h4 className="font-semibold text-[#264143]">{definition.title}</h4>
          <p className="mt-1 text-xs leading-relaxed text-[#657675]">{definition.description}</p></div>
      </header>
      {report.status === 'unavailable' ? (
        <p className="mt-4 rounded-xl bg-[#FAF8F4] p-3 text-sm text-[#657675]">This report is temporarily unavailable from Google. Other reports may still be available.</p>
      ) : (
        <div className="mt-4 space-y-4">
          {report.flags.filter(flag => dataFlags[flag]).length > 0 && (
            <ul className="space-y-1 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {report.flags.filter(flag => dataFlags[flag]).map(flag => <li key={flag}>{dataFlags[flag]}</li>)}
            </ul>
          )}
          {!report.rows.length ? (
            <p className="rounded-xl bg-[#FAF8F4] p-3 text-sm text-[#657675]">{report.status === 'limited'
              ? 'No rows can be shown for this restricted report.'
              : 'Google returned no activity for this report in the selected date range.'}</p>
          ) : (
            <>
              <div className="space-y-3" aria-label={'Top rows ranked by ' + main.label}>
                {report.rows.slice(0, 6).map((row, i) => (
                  <div key={i + ':' + row.label} className="min-w-0">
                    <div className="mb-1 flex justify-between gap-3 text-xs font-medium text-[#264143]">
                      <span className="break-all">{displayLabel(row.label)}</span>
                      <span className="shrink-0 font-mono tabular-nums">{number(row.metrics[main.key], main.key)}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#E9EEE7]" aria-hidden="true">
                      <div className="h-full rounded-full bg-[#3E6B48]" style={{ width: Math.max(0, Math.min(100, (row.metrics[main.key] ?? 0) / max * 100)) + '%' }} />
                    </div>
                  </div>
                ))}
              </div>
              <details className="rounded-xl border border-[#E7E3DC]">
                <summary className="cursor-pointer px-3 py-2 text-xs font-semibold text-[#264143]">
                  View report data · {report.rows.length.toLocaleString('en-IN')} rows
                </summary>
                <div className="overflow-x-auto">
                  <table className="w-full border-t border-[#E7E3DC] text-left text-xs text-[#264143]">
                    <caption className="sr-only">{definition.title} metrics</caption>
                    <thead className="bg-[#FAF8F4]"><tr><th scope="col" className="px-2.5 py-2">Dimension</th>
                      {definition.columns.map(col => <th key={col.key} scope="col" className="whitespace-nowrap px-2.5 py-2 text-right">{col.label}</th>)}</tr></thead>
                    <tbody>{report.rows.map((row, i) => <tr key={i + ':' + row.label} className="border-t border-[#ECE9E1]">
                      <th scope="row" className="break-all px-2.5 py-2 font-medium">{displayLabel(row.label)}</th>
                      {definition.columns.map(col => <td key={col.key} className="whitespace-nowrap px-2.5 py-2 text-right font-mono tabular-nums">{number(row.metrics[col.key], col.key)}</td>)}
                    </tr>)}</tbody>
                  </table>
                </div>
              </details>
              <p className="text-xs leading-relaxed text-[#657675]">
                {report.rowCount !== null && report.rowCount > report.rows.length
                  ? 'Showing top ' + number(report.rows.length) + ' of ' + number(report.rowCount) + ' reported rows. '
                  : 'Showing ' + number(report.rows.length) + ' reported rows. '}
                {definition.key === 'events' ? 'Events count actions, not unique people.' : 'User counts can overlap across dimensions and should not be added together.'}
              </p>
            </>
          )}
        </div>
      )}
    </article>
  );
};

const SnapshotCard: React.FC<{ definition: Definition; report: Report; onOpen: () => void }> = ({ definition, report, onOpen }) => {
  const Icon = definition.icon;
  const top = hasRows(report) ? report.rows[0] : null;
  const primary = definition.columns[0];
  return (
    <button type="button" onClick={onOpen} className="flex min-w-0 flex-col rounded-2xl border border-[#E7E3DC] bg-white p-4 text-left transition hover:border-[#3E6B48]/35 hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3E6B48]">
      <div className="flex items-center justify-between gap-2"><p className="text-xs font-semibold uppercase tracking-wider text-[#657675]">{definition.nav}</p>
        <Icon className="h-4 w-4 shrink-0 text-[#3E6B48]" aria-hidden="true" /></div>
      <p className="mt-3 break-all text-xl font-bold text-[#264143]">{top ? number(top.metrics[primary.key], primary.key) : '—'}</p>
      <p className="mt-1 break-all text-xs leading-snug text-[#657675]">{top
        ? primary.label + ' · Top reported: ' + displayLabel(top.label)
        : report.status === 'unavailable' ? 'Report temporarily unavailable' : 'No rows available in this range'}</p>
      {report.status === 'limited' && <p className="mt-2 text-xs text-amber-800">Google report limited</p>}
      <p className="mt-auto pt-3 text-xs font-semibold text-[#3E6B48]">Open report →</p>
    </button>
  );
};

export const V15Ga4BusinessIntelligence: React.FC<{
  report?: Ga4BusinessReport | null;
  business?: Ga4BusinessReports | null;
  dateLabel?: string;
}> = ({ report, business, dateLabel }) => {
  const reportBundle = report ?? business;
  const [view, setView] = useState<View>('snapshot');
  const lookup = (key: ReportKey) => reportBundle?.[key] ?? blank;
  const eventReport = lookup('events');
  const topKeyEvent = hasRows(eventReport)
    ? [...eventReport.rows].filter(row => (row.metrics.keyEvents ?? 0) > 0)
      .sort((a, b) => (b.metrics.keyEvents ?? 0) - (a.metrics.keyEvents ?? 0))[0]
    : undefined;
  const selectedDefinition = definitions.find(item => item.key === view);
  const views: { key: View; label: string }[] = [{ key: 'snapshot', label: 'Report snapshot' }, ...definitions.map(item => ({ key: item.key, label: item.nav }))];
  return (
    <section className="space-y-4 rounded-3xl border border-[#DDE5D9] bg-[#F7FAF5] p-3 sm:p-5" data-testid="v15-ga4-business-intelligence" aria-label="Analytics Intelligence">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[#3E6B48]"><Gauge className="h-5 w-5" aria-hidden="true" /><span className="text-xs font-semibold uppercase tracking-widest">Business intelligence</span></div>
          <h3 className="mt-1 text-xl font-bold text-[#264143]">Analytics Intelligence</h3>
          <p className="mt-1 text-sm leading-relaxed text-[#657675]">Audience, acquisition, engagement, tracked business objectives and technology from Google Analytics.{dateLabel ? ' · ' + dateLabel : ''}</p>
        </div>
        <span className="shrink-0 rounded-full border border-[#CBD9CB] bg-white px-3 py-1.5 text-xs font-semibold text-[#3E6B48]">GA4 · Read-only</span>
      </header>
      <nav className="flex flex-wrap gap-2" aria-label="Intelligence report navigation">
        {views.map(item => <button type="button" key={item.key} onClick={() => setView(item.key)} aria-pressed={view === item.key}
          className={'rounded-xl px-3 py-2.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3E6B48] ' + (view === item.key ? 'bg-[#264143] text-white' : 'border border-[#DCE4D8] bg-white text-[#264143] hover:bg-[#EEF3EC]')}>
          {item.label}
        </button>)}
      </nav>
      {view === 'snapshot' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {definitions.map(item => <SnapshotCard key={item.key} definition={item} report={lookup(item.key)} onOpen={() => setView(item.key)} />)}
            <article className="min-w-0 rounded-2xl border border-[#E7E3DC] bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#657675]">Key event signal</p>
              <p className="mt-3 break-all text-xl font-bold text-[#264143]">{topKeyEvent ? number(topKeyEvent.metrics.keyEvents, 'keyEvents') : '—'}</p>
              <p className="mt-1 break-all text-xs leading-relaxed text-[#657675]">{topKeyEvent
                ? 'Most key events among returned rows: ' + displayLabel(topKeyEvent.label)
                : eventReport.status === 'unavailable' ? 'Event report temporarily unavailable'
                  : 'No positive key event counts among available rows; tracking or configuration may limit this result.'}</p>
              <button type="button" onClick={() => setView('events')} className="mt-3 text-xs font-semibold text-[#3E6B48]">View events →</button>
            </article>
          </div>
          <div className="rounded-2xl border border-[#DDE5D9] bg-white p-4 text-xs leading-relaxed text-[#657675]">
            <h4 className="mb-2 font-semibold text-[#264143]">How to use these insights</h4>
            <ul className="ml-4 list-disc space-y-1">
              <li>Compare acquisition sources with landing-page engagement before changing your content or promotion.</li>
              <li>Use audience and technology reports to prioritize device testing.</li>
              <li>Check GA4 key event configuration before interpreting tracked actions as business outcomes.</li>
            </ul>
            <p className="mt-3">The snapshot ranks the actual returned GA4 report rows. These are not Google-generated recommendations, predicted outcomes or CRM lead counts.</p>
          </div>
        </div>
      ) : selectedDefinition ? <ReportCard definition={selectedDefinition} report={lookup(selectedDefinition.key)} /> : null}
      <p className="text-xs leading-relaxed text-[#657675]">Google calculates these historical reports for the selected property and date range. Privacy thresholds, processing delay and top-row limits can affect the results. Realtime activity is shown separately.</p>
    </section>
  );
};
