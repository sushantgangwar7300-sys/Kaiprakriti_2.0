import React, { useEffect, useId, useRef, useState } from 'react';
import { Activity, CalendarDays } from 'lucide-react';
import type { V15AnalyticsResponse } from '../services/v15Api';
import type { Ga4BusinessReports } from './V15Ga4BusinessIntelligence';

type Minute = { minutesAgo: number; activeUsers: number; screenPageViews: number };
type DailyPoint = { date: string; totalUsers: number; sessions: number; screenPageViews: number };
type BaseRealtime = NonNullable<V15AnalyticsResponse['realtime']>;
type BaseAggregate = NonNullable<V15AnalyticsResponse['aggregate']>;
export type VisualAnalyticsResponse = Omit<V15AnalyticsResponse, 'realtime' | 'aggregate'> & {
  realtime?: BaseRealtime & { minutes?: Minute[] | null; fetchedAt?: string };
  aggregate?: BaseAggregate & {
    daily?: { timeZone: string | null; completeCalendar: boolean; points: DailyPoint[] } | null;
    business?: Ga4BusinessReports | null;
    historicalCountries?: {
      rows: { country: string; totalUsers: number; screenPageViews: number }[];
      rowCount: number;
      subjectToThresholding: boolean;
      dataLossFromOtherRow: boolean;
      sampled: boolean;
    } | null;
    fetchedAt?: string;
  };
};

const nfmt = new Intl.NumberFormat();
const shortDate = (s: string) => new Date(s + 'T00:00:00Z').toLocaleDateString('en-IN', {
  day: 'numeric', month: 'short', timeZone: 'UTC',
});
type ChartPoint = { label: string; longLabel: string; value: number };

const Chart: React.FC<{ points: ChartPoint[]; metric: string; bars?: boolean; tint?: string }> = ({ points, metric, bars, tint = '#3E6B48' }) => {
  const uid = useId().replace(/:/g, '');
  const container = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(700);
  useEffect(() => {
    if (!container.current) return;
    const target = container.current;
    const measure = () => setWidth(Math.max(240, Math.min(1000, Math.round(target.getBoundingClientRect().width))));
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  const max = Math.max(1, ...points.map(p => p.value));
  const roughStep = max / 4;
  const power = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const step = Math.max(1, Math.ceil(roughStep / power) * power);
  const top = Math.ceil(max / step) * step;
  const compact = width < 400;
  const height = compact ? 210 : 250, left = compact ? 38 : 52, right = compact ? 12 : 18, plotH = height - 58, plotW = width - left - right, topPad = 12;
  const baseline = topPad + plotH;
  const dx = plotW / Math.max(1, points.length);
  const xAt = (i: number) => bars ? left + (i + .5) * dx : left + i * plotW / Math.max(1, points.length - 1);
  const yAt = (v: number) => baseline - v / top * plotH;
  const polyline = points.map((p, i) => [xAt(i), yAt(p.value)].join(',')).join(' ');
  const fill = points.length > 0 ? [left + ',' + baseline, polyline, xAt(points.length - 1) + ',' + baseline].join(' ') : '';
  const tickCount = Math.min(compact ? 3 : 5, points.length);
  const ticks = [...new Set([0, ...Array.from({ length: tickCount }, (_, i) => Math.round(i * (points.length - 1) / Math.max(1, tickCount - 1)))])];
  const yTicks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  return (
    <div ref={container} className="space-y-2 min-w-0">
      <svg viewBox={'0 0 ' + width + ' ' + height} role="img" aria-label={metric + ' trend. Values available in data table below.'} className="w-full h-auto overflow-visible">
        <defs>
          <linearGradient id={uid + '-fill'} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={tint} stopOpacity=".22" />
            <stop offset="100%" stopColor={tint} stopOpacity=".02" />
          </linearGradient>
        </defs>
        {yTicks.map(t => (
          <g key={t}>
            <line x1={left} y1={yAt(t)} x2={width - right} y2={yAt(t)} stroke="#E7E3DC" strokeDasharray={t === 0 ? undefined : '4 4'} />
            <text x={left - 8} y={yAt(t) + 4} fontSize="12" textAnchor="end" fill="#657675">{nfmt.format(t)}</text>
          </g>
        ))}
        {bars ? points.map((p, i) => (
          <g key={i}>
            <rect x={xAt(i) - dx * .34} y={p.value > 0 ? yAt(p.value) : baseline - 1} width={Math.max(3, dx * .68)} height={Math.max(1, baseline - yAt(p.value))} rx="3" fill={p.value > 0 ? tint : '#D8DFD7'} />
            <rect x={xAt(i) - dx * .5} y={topPad} width={dx} height={plotH} fill="transparent"><title>{p.longLabel + ': ' + nfmt.format(p.value) + ' ' + metric}</title></rect>
          </g>
        )) : (
          <>
            {points.length > 1 && <polygon points={fill} fill={'url(#' + uid + '-fill)'} />}
            {points.length > 1 && <polyline points={polyline} fill="none" stroke={tint} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />}
            {points.map((p, i) => (points.length <= 60 || i % 7 === 0 || i === points.length - 1) && (
              <g key={i}>
                <circle cx={xAt(i)} cy={yAt(p.value)} r={points.length > 10 ? 2.5 : 4} fill={tint} stroke="white" strokeWidth="1.5" />
                <circle cx={xAt(i)} cy={yAt(p.value)} r="10" fill="transparent"><title>{p.longLabel + ': ' + nfmt.format(p.value) + ' ' + metric}</title></circle>
              </g>
            ))}
          </>
        )}
        {ticks.filter(i => Boolean(points[i])).map((i, k) => <text key={i} x={xAt(i)} y={baseline + 24} textAnchor={k === 0 ? 'start' : k === ticks.length - 1 ? 'end' : 'middle'} fontSize="12" fill="#657675">{points[i].label}</text>)}
      </svg>
      <details className="group text-xs text-[#264143]">
        <summary className="cursor-pointer font-semibold">View chart data</summary>
        <div className="max-h-52 overflow-y-auto mt-2 rounded-xl border border-[#E7E3DC]">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-[#FAF8F5]">
              <tr><th scope="col" className="px-3 py-2">Time</th><th scope="col" className="px-3 py-2 text-right">{metric}</th></tr>
            </thead>
            <tbody className="divide-y divide-[#E7E3DC]">
              {points.map((p, i) => <tr key={i}><td className="px-3 py-1.5">{p.longLabel}</td><td className="px-3 py-1.5 text-right tabular-nums">{nfmt.format(p.value)}</td></tr>)}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
};

const Toggle: React.FC<{ choices: { id: string; label: string }[]; current: string; select: (id: string) => void; label: string }> = ({ choices, current, select, label }) => (
  <div className="flex flex-wrap gap-1 rounded-xl border border-[#E7E3DC] bg-[#FAF8F5] p-1" role="group" aria-label={label}>
    {choices.map(choice => <button type="button" key={choice.id} aria-pressed={current === choice.id} onClick={() => select(choice.id)} className={'text-xs font-semibold py-1.5 px-2.5 rounded-lg transition-colors ' + (current === choice.id ? 'bg-[#264143] text-white' : 'text-[#264143] hover:bg-white')}>{choice.label}</button>)}
  </div>
);

export const V15Ga4Visuals: React.FC<{ data: VisualAnalyticsResponse }> = ({ data }) => {
  const [minuteMetric, setMinuteMetric] = useState<'screenPageViews' | 'activeUsers'>('screenPageViews');
  const [dailyMetric, setDailyMetric] = useState<'screenPageViews' | 'totalUsers' | 'sessions'>('screenPageViews');
  const minuteName = minuteMetric === 'screenPageViews' ? 'Views' : 'Active users';
  const dailyName = dailyMetric === 'screenPageViews' ? 'Views' : dailyMetric === 'totalUsers' ? 'Users' : 'Sessions';
  const minutePoints: ChartPoint[] = (data.realtime?.minutes || []).map(p => ({
    label: p.minutesAgo === 0 ? 'Now' : '-' + p.minutesAgo + 'm',
    longLabel: p.minutesAgo === 0 ? 'Current (partial) minute' : p.minutesAgo + ' minutes ago',
    value: p[minuteMetric],
  }));
  const daily = data.aggregate?.daily;
  const dailyPoints: ChartPoint[] = (daily?.points || []).map(p => ({
    label: shortDate(p.date), longLabel: p.date, value: p[dailyMetric],
  }));
  return (
    <div className="grid grid-cols-1 xl:grid-cols-5 gap-5" data-testid="ga4-visual-timelines">
      <section className="min-w-0 xl:col-span-3 rounded-3xl border border-[#E7E3DC] bg-white shadow-sm p-4 sm:p-6 space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex items-center gap-2 text-xs text-[#3E6B48] font-semibold uppercase tracking-wider"><CalendarDays className="w-4 h-4" /> Acquisition trend</p>
            <h3 className="font-serif font-bold text-xl text-[#264143]">Daily website activity</h3>
            <p className="text-xs text-[#657675] mt-1">{data.dateLabel}{daily?.timeZone ? ' | ' + daily.timeZone : ''}</p>
          </div>
          <Toggle label="Daily trend metric" current={dailyMetric} select={s => setDailyMetric(s as typeof dailyMetric)} choices={[{ id: 'screenPageViews', label: 'Views' }, { id: 'totalUsers', label: 'Users' }, { id: 'sessions', label: 'Sessions' }]} />
        </header>
        {!daily ? <p role="status" className="py-12 text-center text-sm text-[#657675]">Daily report is unavailable. Summary totals remain available.</p> : dailyPoints.length === 0 ? <p className="py-12 text-center text-sm text-[#657675]">GA4 returned no daily data for this period.</p> : <>
          <div className="flex flex-wrap items-baseline gap-2">
            <strong className="font-serif text-3xl text-[#264143]">{nfmt.format(dailyPoints[dailyPoints.length - 1].value)}</strong>
            <span className="text-sm text-[#657675]">{dailyName.toLowerCase()} on {dailyPoints[dailyPoints.length - 1].label}</span>
          </div>
          <Chart points={dailyPoints} metric={dailyName} />
          <p className="text-[11px] leading-relaxed text-[#657675]">{daily.completeCalendar ? 'Includes each day in the selected period. Today, if included, is partial.' : 'Only dates returned by Google are shown; omitted days are not estimated.'} Daily unique users may overlap across dates.</p>
        </>}
      </section>
      <section className="min-w-0 xl:col-span-2 rounded-3xl border border-[#E7E3DC] bg-white shadow-sm p-4 sm:p-6 space-y-4">
        <header className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <p className="flex items-center gap-2 text-xs text-[#D96846] font-semibold uppercase tracking-wider"><Activity className="w-4 h-4" /> Recent activity</p>
            <h3 className="font-serif font-bold text-xl text-[#264143]">Last 30 minutes</h3>
            <p className="text-xs text-[#657675] mt-1">Minute-by-minute Google Analytics activity</p>
          </div>
          <Toggle label="Realtime metric" current={minuteMetric} select={s => setMinuteMetric(s as typeof minuteMetric)} choices={[{ id: 'screenPageViews', label: 'Views' }, { id: 'activeUsers', label: 'Users' }]} />
        </header>
        {!data.realtime?.minutes ? <p role="status" className="py-12 text-center text-sm text-[#657675]">Minute report is unavailable. Realtime totals remain available.</p> : minutePoints.length === 0 ? <p className="py-12 text-center text-sm text-[#657675]">GA4 returned no minute activity.</p> : <>
          <div className="flex flex-wrap items-baseline gap-2">
            <strong className="font-serif text-3xl text-[#264143]">{nfmt.format(minuteMetric === 'screenPageViews' ? data.realtime.screenPageViews : data.realtime.activeUsers)}</strong>
            <span className="text-sm text-[#657675]">{minuteName.toLowerCase()} in the rolling window</span>
          </div>
          <Chart points={minutePoints} metric={minuteName} bars tint="#D96846" />
          <p className="text-[11px] leading-relaxed text-[#657675]">Current minute is partial. A visitor may appear in multiple minute buckets, so unique user counts are not summed.</p>
        </>}
      </section>
    </div>
  );
};

export const Ga4RankBar: React.FC<{ value: number; maximum: number; tint?: string }> = ({ value, maximum, tint = '#3E6B48' }) => (
  <div className="h-1.5 rounded-full overflow-hidden bg-[#EAEFE9]" aria-hidden="true">
    <div className="h-full rounded-full transition-[width] duration-300" style={{ backgroundColor: tint, width: (maximum > 0 ? Math.min(100, Math.max(0, value / maximum * 100)) : 0) + '%' }} />
  </div>
);