import React, { useCallback, useEffect, useRef, useState } from 'react';
import { deleteV15Lead, fetchV15LeadDetail, fetchV15Leads, followV15Lead, V15AdminJobSummary, V15AdminLeadDetail, V15AdminLeadRow, V15AdminListResponse } from '../services/v15Api';
import { ShieldCheck, RefreshCw, Eye, EyeOff, Trash2, ChevronLeft, ChevronRight, Copy, ArrowUpRight, CalendarDays, Users, Target, Inbox } from 'lucide-react';

const stages = ['new', 'contacted', 'qualified', 'closed'] as const;
const labels: Record<string, string> = { new:'New', contacted:'Contacted', qualified:'Qualified', closed:'Closed', academy:'Academy', advisory:'Advisory', general:'General', cbam:'CBAM', brsr:'BRSR', ghg:'GHG', esg:'ESG' };
const fmt = (s: string) => labels[s] || s || 'Unknown';
const formatDate = (value: number | string) => new Date(Number(value)).toLocaleString('en-IN', {dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'});
const dayLabel = (d: number) => new Date(d * 86400000).toLocaleDateString('en-IN',{day:'numeric',month:'short',timeZone:'UTC'});
const colour: Record<string,string> = {new:'#B86B32',contacted:'#507EAE',qualified:'#36765F',closed:'#777B78'};
type Summary = NonNullable<V15AdminListResponse['summary']>;
type LeadDetail = V15AdminLeadDetail;
const blankSummary: Summary = { breakdown: [], daily: [] };

function Distribution({ title, rows }: { title: string; rows: { label: string; n: number }[] }) {
  const max = Math.max(1,...rows.map(r=>r.n));
  return <section className="min-w-0 rounded-2xl border border-[#E7E3DC] bg-white p-4">
    <h4 className="font-semibold text-sm text-[#264143] mb-4">{title}</h4>
    {rows.length ? <div className="space-y-3">{rows.map(r=><div key={r.label}>
      <div className="flex justify-between items-center text-xs gap-3 mb-1"><span className="truncate" title={fmt(r.label)}>{fmt(r.label)}</span><strong className="tabular-nums">{r.n.toLocaleString()}</strong></div>
      <div className="h-2 rounded-full bg-[#EEF0EB]"><div className="h-2 rounded-full" style={{width:(100*r.n/max)+'%',background:colour[r.label] || '#397C6B'}}/></div>
    </div>)}</div>:<p className="text-xs text-slate-500">No records yet</p>}
  </section>;
}
export const V15PostgresLeadsPanel: React.FC = () => {
  const [rows,setRows] = useState<V15AdminLeadRow[]>([]);
  const [total,setTotal] = useState(0);
  const [filteredTotal,setFilteredTotal] = useState(0);
  const [summary,setSummary] = useState<Summary>(blankSummary);
  const [jobs,setJobs] = useState<V15AdminJobSummary[]>([]);
  const [details,setDetails] = useState<Record<string,LeadDetail>>({});
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [category,setCategory]=useState('');
  const [stage,setStage]=useState('');
  const [topic,setTopic]=useState('');
  const [offset,setOffset]=useState(0);
  const [reveal,setReveal]=useState(false);
  const [expanded,setExpanded]=useState<string|null>(null);
  const [chartDays,setChartDays]=useState<7|30>(30);
  const [copied,setCopied]=useState('');
  const loadId=useRef(0);
  const load = useCallback(async () => {
    const current=++loadId.current; setLoading(true); setError('');
    try {
      const res = await fetchV15Leads({category, stage, topic, offset, reveal});
      if(current!==loadId.current)return;
      setRows(res.rows || []);
      setTotal(Number(res.total || 0)); setFilteredTotal(Number(res.filteredTotal ?? res.total ?? 0));
      setSummary(res.summary || blankSummary); setJobs(res.jobs || []);
      setDetails(reveal ? (res.details || {}) : {});
    } catch (err) {
      if(current!==loadId.current)return;
      setError(err instanceof Error ? err.message : 'Unable to access leads.');
      setDetails({}); setRows([]); setTotal(0); setFilteredTotal(0); setSummary(blankSummary); setJobs([]);
    } finally {if(current===loadId.current)setLoading(false);}
  },[category,stage,topic,offset,reveal]);
  useEffect(()=>{void load();},[load]);
  const handleDecrypt=async(id:string)=>{
    if (details[id]) {setExpanded(expanded===id?null:id);return;}
    try {
      const current=loadId.current; const d=await fetchV15LeadDetail(id);
      if(current!==loadId.current)return;
      setDetails(prev=>({...prev,[id]:d})); setExpanded(id);
    } catch(err){setError(err instanceof Error ? err.message : 'Unable to decrypt enquiry.');}
  };
  const handleStage=async(id:string,next:V15AdminLeadRow['stage'])=>{
    try {await followV15Lead(id,next); await load();} catch(err){setError(err instanceof Error ? err.message : 'Unable to update stage.');}
  };
  const handleDelete=async(id:string)=>{
    if(!window.confirm('Delete this encrypted PostgreSQL lead and its queued outbox jobs?')) return;
    try {await deleteV15Lead(id);setExpanded(null);await load();}catch(err){setError(err instanceof Error?err.message:'Unable to delete lead.');}
  };
  const getGroup=(dim:string)=>summary.breakdown.filter(x=>x.dimension===dim).map(x=>({label:x.label,n:Number(x.n)||0})).sort((a,b)=>b.n-a.n);
  const stageNumbers=stages.map(s=>({label:s,n:getGroup('stage').find(x=>x.label===s)?.n||0}));
  const dayNow=Math.floor(Date.now()/86400000);
  const daily=Array.from({length:chartDays},(_,i)=>{
    const day=dayNow-chartDays+1+i;
    return {day,n:Number(summary.daily.find(x=>Number(x.day)===day)?.n||0)};
  });
  const max=Math.max(1,...daily.map(d=>d.n));
  const clearView=()=>{++loadId.current;setDetails({});setExpanded(null);};
  const toggleReveal=()=>{clearView();setReveal(v=>!v);};
  const filter=(setter:(v:string)=>void,v:string)=>{clearView();setOffset(0);setter(v);};
  const kpis=[
    {label:'Total enquiries',n:total,Icon:Users,sub:'All PostgreSQL leads'},
    {label:'New / awaiting contact',n:stageNumbers[0].n,Icon:Inbox,sub:'Needs follow-up'},
    {label:'In conversation',n:stageNumbers[1].n+stageNumbers[2].n,Icon:Target,sub:'Contacted + qualified'},
    {label:'Closed',n:stageNumbers[3].n,Icon:ShieldCheck,sub:'Closed stage; not necessarily sold'},
  ];
  return <div className="min-w-0 space-y-4 sm:space-y-5">
    <div className="rounded-3xl overflow-hidden bg-[#173B3A] text-white p-5 sm:p-7 flex flex-col md:flex-row justify-between md:items-center gap-4">
      <div><div className="text-[11px] tracking-[.17em] uppercase text-[#A9CABE] flex gap-2 items-center"><ShieldCheck className="w-4 h-4"/> Secure enquiry intelligence</div>
        <h3 className="font-serif text-2xl sm:text-3xl font-bold mt-2">PostgreSQL Encrypted Leads (V15)</h3>
        <p className="text-sm text-[#C7DED5] mt-2">{total} encrypted record{total!==1?"s":""} · Personal details protected until revealed</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 self-start md:self-auto"><a href="#v15-lead-directory" className="min-h-11 inline-flex items-center justify-center rounded-xl border border-white/25 px-3 py-2.5 text-sm font-semibold xl:hidden">View lead directory</a><button type="button" onClick={()=>void load()} disabled={loading} className="min-h-11 rounded-xl border border-white/25 px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-2"><RefreshCw className={'w-4 h-4 '+(loading?'animate-spin':'')}/> Refresh</button></div>
    </div>
    {error&&<div role="alert" className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">{error}</div>}
    {loading&&<p role="status" className="text-xs text-slate-500">Refreshing secure lead data…</p>}
    {!error&&<>
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3">{kpis.map(k=><div key={k.label} className="min-w-0 rounded-2xl border border-[#E7E3DC] bg-white p-3 sm:p-4 shadow-sm">
      <div className="flex justify-between items-center gap-2 text-xs font-medium text-[#526964]"><span className="min-w-0 break-words">{k.label}</span><k.Icon className="w-4 h-4 shrink-0 text-[#397C6B]"/></div>
      <div className="font-serif text-2xl sm:text-3xl font-bold text-[#264143] mt-2 sm:mt-3 tabular-nums break-words">{k.n.toLocaleString()}</div><p className="text-[11px] text-slate-500 mt-1">{k.sub}</p>
    </div>)}</div>
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
      <section className="xl:col-span-2 rounded-2xl border border-[#E7E3DC] bg-white p-4 sm:p-5 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h4 className="text-sm font-bold text-[#264143] flex items-center gap-2"><CalendarDays className="w-4 h-4"/> Enquiries by day (UTC)</h4><p className="text-xs text-slate-500 mt-1">Actual PostgreSQL submissions · {daily.reduce((s,d)=>s+d.n,0)} in range</p></div>
          <div className="inline-flex bg-[#F1F5F0] rounded-lg p-1 text-xs">{([7,30] as const).map(d=><button key={d} type="button" onClick={()=>setChartDays(d)} className={'px-3 py-1 rounded-md '+(chartDays===d?'bg-[#264143] text-white':'text-[#264143]')} aria-pressed={chartDays===d}>{d} days</button>)}</div>
        </div>
        <div className="flex items-end gap-[3px] h-40 border-b border-[#E7E3DC] mt-4" role="img" aria-label={'Daily leads: '+daily.map(d=>dayLabel(d.day)+': '+d.n).join(', ')}>
          {daily.map(d=><div key={d.day} className="flex-1 min-w-0 h-full flex items-end group relative" title={dayLabel(d.day)+': '+d.n+' leads'}><div className="w-full rounded-t-sm bg-[#397C6B] group-hover:bg-[#D49153]" style={{height:d.n?Math.max(4,d.n/max*100)+'%':'1px',opacity:d.n?1:.24}}/></div>)}
        </div>
        <div className="flex justify-between text-[11px] text-slate-500 mt-2"><span>{dayLabel(daily[0].day)}</span><span>{dayLabel(daily[daily.length-1].day)}</span></div>
      </section>
      <Distribution title="Lead pipeline" rows={stageNumbers}/>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3"><Distribution title="Enquiry category" rows={getGroup('category')}/><Distribution title="Course / topic interest" rows={getGroup('topic')}/><Distribution title="Submission pages" rows={getGroup('source').slice(0,8)}/></div>
    </>}
    <section id="v15-lead-directory" className="min-w-0 bg-white rounded-2xl border border-[#E7E3DC] overflow-hidden scroll-mt-4">
      <div className="p-4 sm:p-5 flex flex-wrap gap-3 items-start justify-between"><div><h4 className="text-base font-bold text-[#264143]">Lead directory</h4><p className="text-xs text-slate-500 mt-1">{filteredTotal.toLocaleString()} matching enquiries · submission time IST</p></div>
      <button type="button" disabled={loading} onClick={toggleReveal} className="min-h-11 w-full sm:w-auto justify-center text-xs font-semibold rounded-xl px-3 py-2.5 border border-[#264143]/20 flex items-center gap-2 text-[#264143]">{reveal?<EyeOff className="w-4 h-4"/>:<Eye className="w-4 h-4"/>}{reveal?'Hide contact details':'Show contact details on this page'}</button></div>
      <div className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <label className="space-y-1"><span className="block text-slate-500">Category</span><select aria-label="Filter lead category" value={category} onChange={e=>filter(setCategory,e.target.value)} className="min-h-11 w-full p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E7E3DC]"><option value="">All categories</option>{['general','advisory','academy'].map(s=><option key={s} value={s}>{fmt(s)}</option>)}</select></label>
        <label className="space-y-1"><span className="block text-slate-500">Stage</span><select aria-label="Filter lead stage" value={stage} onChange={e=>filter(setStage,e.target.value)} className="min-h-11 w-full p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E7E3DC]"><option value="">All stages</option>{stages.map(s=><option key={s} value={s}>{fmt(s)}</option>)}</select></label>
        <label className="space-y-1"><span className="block text-slate-500">Topic</span><select aria-label="Filter lead topic" value={topic} onChange={e=>filter(setTopic,e.target.value)} className="min-h-11 w-full p-2.5 rounded-xl bg-[#FAF8F5] border border-[#E7E3DC]"><option value="">All topics</option>{['general','cbam','brsr','ghg','esg'].map(s=><option key={s} value={s}>{fmt(s)}</option>)}</select></label>
      </div>
      <div className="min-w-0 border-t border-[#E7E3DC] xl:overflow-x-auto">
        <table role="table" aria-label="Encrypted lead directory" className="block w-full text-left text-sm xl:table xl:min-w-[1060px] xl:text-xs">
          <thead className="hidden bg-[#F1F5F0] text-[#49605A] xl:table-header-group" role="rowgroup"><tr role="row">{['Reference / submitted','Full name','Contact number','Profession','Email address','Category / source','Stage','Actions'].map(x=><th role="columnheader" scope="col" key={x} className="px-3 py-3 font-semibold">{x}</th>)}</tr></thead>
          <tbody role="rowgroup" className="block space-y-3 bg-[#FAF8F5] p-3 xl:table-row-group xl:space-y-0 xl:divide-y xl:divide-[#E7E3DC] xl:bg-white xl:p-0">{rows.map(r=>{
            const d=details[r.id], missing=d?'Not supplied':'Protected';
            return <React.Fragment key={r.id}><tr role="row" className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-3 rounded-xl border border-[#E7E3DC] bg-white p-3 align-top shadow-xs xl:table-row xl:rounded-none xl:border-0 xl:p-0 xl:shadow-none xl:hover:bg-[#FAF8F5]">
              <td role="cell" className="col-span-2 block min-w-0 border-b border-[#E7E3DC] pb-3 xl:table-cell xl:border-0 xl:px-3 xl:py-3 xl:max-w-[185px]"><span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500 xl:hidden">Reference / submitted</span><div className="font-mono font-bold text-[#264143]">#{r.id.slice(0,8)}</div><div className="font-mono text-[10px] text-slate-500 break-all mt-1">{r.id}</div><button type="button" title="Copy reference ID" className="min-h-11 rounded-lg border border-[#397C6B]/25 px-2.5 text-xs mt-2 text-[#397C6B] flex items-center gap-1 xl:min-h-0 xl:rounded-none xl:border-0 xl:px-0 xl:mt-1 xl:text-[10px]" onClick={()=>{void navigator.clipboard.writeText(r.id).then(()=>setCopied(r.id)).catch(()=>setError('Copy failed. Select the reference ID instead.'));}}><Copy className="w-3 h-3"/>{copied===r.id?'Copied':'Copy ID'}</button><div className="mt-2 text-slate-500">{formatDate(r.created)}</div></td>
              <td role="cell" className="block min-w-0 break-words font-medium xl:table-cell xl:px-3 xl:py-3"><span className="mb-1 block text-xs font-normal text-slate-500 xl:hidden">Full name</span>{d?.name||missing}</td><td role="cell" className="block min-w-0 break-words xl:table-cell xl:px-3 xl:py-3"><span className="mb-1 block text-xs text-slate-500 xl:hidden">Contact number</span>{d?.phone||missing}</td><td role="cell" className="block min-w-0 break-words xl:table-cell xl:px-3 xl:py-3"><span className="mb-1 block text-xs text-slate-500 xl:hidden">Profession</span>{d?.profession||(r.category==='academy'&&r.source!=='/contact'?d?.organisation:'')||missing}</td><td role="cell" className="block min-w-0 break-all xl:table-cell xl:px-3 xl:py-3 xl:max-w-[195px]"><span className="mb-1 block text-xs text-slate-500 xl:hidden">Email address</span>{d?.email||missing}</td>
              <td role="cell" className="col-span-2 block min-w-0 break-words border-t border-[#E7E3DC] pt-3 xl:table-cell xl:border-0 xl:px-3 xl:py-3"><span className="mb-1 block text-xs text-slate-500 xl:hidden">Category / source</span><span className="font-semibold text-[#264143]">{fmt(r.category)} · {fmt(r.topic)}</span><div className="mt-1 break-all font-mono text-slate-500">{r.source}</div>{d?.journey&&<div className="mt-1 text-[#397C6B]">{d.journey.device} · {d.journey.country||"Country unknown"}</div>}</td>
              <td role="cell" className="col-span-2 block min-w-0 xl:table-cell xl:px-3 xl:py-3"><label className="mb-1 block text-xs text-slate-500 xl:hidden" htmlFor={'v15-stage-'+r.id}>Stage</label><select id={'v15-stage-'+r.id} aria-label={'Stage for '+r.id.slice(0,8)} value={r.stage} onChange={e=>void handleStage(r.id,e.target.value as V15AdminLeadRow['stage'])} className="min-h-11 w-full p-2.5 border rounded-lg font-semibold bg-white xl:min-h-0 xl:w-auto xl:p-1.5" style={{color:colour[r.stage]}}>{stages.map(s=><option value={s} key={s}>{fmt(s)}</option>)}</select></td>
              <td role="cell" className="col-span-2 flex flex-wrap items-center gap-2 xl:table-cell xl:px-3 xl:py-3 xl:whitespace-nowrap"><button type="button" onClick={()=>void handleDecrypt(r.id)} className="min-h-11 flex-1 justify-center bg-[#264143] text-white rounded-lg text-xs px-3 py-2 inline-flex gap-1 items-center xl:min-h-0 xl:flex-none xl:text-[11px] xl:px-2 xl:py-1.5"><Eye className="w-3 h-3"/>{d?'Details':'Decrypt enquiry'}</button> <button type="button" onClick={()=>void handleDelete(r.id)} aria-label={'Delete '+r.id.slice(0,8)} className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 text-red-700 rounded-lg border border-red-200 xl:min-h-0 xl:min-w-0 xl:p-1.5"><Trash2 className="w-4 h-4 xl:w-3.5 xl:h-3.5"/></button></td>
            </tr>{d&&expanded===r.id&&<tr role="row" className="block min-w-0 xl:table-row"><td role="cell" colSpan={8} className="block min-w-0 break-words rounded-xl border border-[#D6E3DA] p-3 sm:p-4 bg-[#F1F5F0] xl:table-cell xl:rounded-none xl:border-0"><div className="font-semibold text-[#264143] mb-2 flex items-center gap-1"><ArrowUpRight className="w-4 h-4"/> Enquiry details</div><p className="whitespace-pre-wrap break-words text-[#264143]">{d.message||'No message supplied'}</p>{d.organisation&&<p className="mt-2 text-slate-500">Organisation / role: {d.organisation}</p>}<div className="mt-3"><LeadJourney detail={d}/></div></td></tr>}</React.Fragment>;
          })}{!rows.length&&!loading&&<tr role="row" className="block xl:table-row"><td role="cell" colSpan={8} className="block p-6 text-center text-slate-500 xl:table-cell">No matching PostgreSQL leads.</td></tr>}</tbody>
        </table>
      </div>
      <div className="p-4 border-t border-[#E7E3DC] flex flex-wrap items-center justify-between text-xs gap-2"><span>Showing {rows.length?offset+1:0}–{offset+rows.length} of {filteredTotal}</span><div className="flex gap-2"><button type="button" disabled={offset===0||loading} onClick={()=>{clearView();setOffset(v=>Math.max(0,v-50));}} className="min-h-11 border rounded-lg px-3 py-2 disabled:opacity-40 inline-flex items-center"><ChevronLeft className="w-4 h-4"/> Previous</button><button type="button" disabled={offset+50>=filteredTotal||loading} onClick={()=>{clearView();setOffset(v=>v+50);}} className="min-h-11 border rounded-lg px-3 py-2 disabled:opacity-40 inline-flex items-center">Next <ChevronRight className="w-4 h-4"/></button></div></div>
    </section>
    {jobs.length>0&&<section className="rounded-2xl border border-[#E7E3DC] bg-white p-4"><h4 className="font-semibold text-sm text-[#264143] mb-2">Notification delivery status</h4><div className="flex gap-2 flex-wrap text-xs">{jobs.map((j,i)=><span key={i} className="rounded-full border border-[#E7E3DC] px-3 py-1 bg-[#FAF8F5]">{j.kind}{j.recipient_slot?' ('+j.recipient_slot+')':''}: {j.state} × {j.n}</span>)}</div></section>}
  </div>;
};
function LeadJourney({detail}:{detail:LeadDetail}){
  const j=detail.journey;
  if(!j)return <p className="text-xs text-slate-500">No consented journey data available for this lead.</p>;
  const elapsed=Math.max(0,Math.floor(j.durationMs/1000));
  return <div className="rounded-xl border border-[#D6E3DA] bg-white p-4 text-xs space-y-3">
    <h5 className="font-semibold text-sm text-[#264143]">Consented visitor journey</h5>
    <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-2">
      <div><span className="text-slate-500 block">Device</span><strong>{j.device}</strong></div>
      <div><span className="text-slate-500 block">Country</span><strong>{j.country||'Unknown'}</strong></div>
      <div><span className="text-slate-500 block">Arrival source</span><strong className="break-all">{j.referrerHost||j.referrerKind||'Unknown'}</strong></div>
      <div><span className="text-slate-500 block">Time since opt-in</span><strong>{Math.floor(elapsed/60)}m {elapsed%60}s</strong></div>
    </div>
    <div><span className="text-slate-500">Consent start page: </span><strong className="break-all">{j.landingPath}</strong><span className="text-slate-500"> · Started: {formatDate(j.startedAt)}</span></div>
    <ol className="border-l-2 border-[#397C6B]/30 ml-2 space-y-3">{j.pages.map((v,i)=><li key={i} className="relative pl-4"><span className="absolute -left-[5px] top-1 w-2 h-2 rounded-full bg-[#397C6B]"/><strong className="break-all font-mono">{v.path}</strong><span className="block text-slate-500">{formatDate(v.at)}</span></li>)}</ol>
    {!!j.actions?.length&&<div><h6 className="font-semibold text-[#264143] mb-2">Key interactions</h6><ol className="space-y-2">{j.actions.map((a,i)=><li key={i} className="flex flex-wrap gap-2 items-center py-2 border-t border-[#E7E3DC]"><span className="rounded-full bg-[#E7F1E9] px-2 py-1 text-[#264143] font-semibold">{a.kind==='form_submit'?'Form submitted':a.kind==='contact_cta'?'Contact link clicked':'Academy link clicked'}</span><span className="font-mono break-all">{a.path} → {a.target}</span><span className="ml-auto text-slate-500">{formatDate(a.at)}</span></li>)}</ol></div>}
    <p className="text-[11px] text-slate-500">Only consented page visits and selected interactions are recorded. Country and device may be approximate.</p>
  </div>;
}
