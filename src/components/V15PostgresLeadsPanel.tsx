import React, { useCallback, useEffect, useState } from 'react';
import {
  deleteV15Lead,
  fetchV15LeadDetail,
  fetchV15Leads,
  followV15Lead,
  V15AdminJobSummary,
  V15AdminLeadDetail,
  V15AdminLeadRow,
} from '../services/v15Api';
import { ShieldCheck, RefreshCw, Eye, Trash2 } from 'lucide-react';

export const V15PostgresLeadsPanel: React.FC = () => {
  const [rows, setRows] = useState<V15AdminLeadRow[]>([]);
  const [total, setTotal] = useState(0);
  const [jobs, setJobs] = useState<V15AdminJobSummary[]>([]);
  const [details, setDetails] = useState<Record<string, V15AdminLeadDetail>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchV15Leads({});
      setRows(res.rows || []);
      setTotal(Number(res.total || 0));
      setJobs(res.jobs || []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Operator session required to inspect PostgreSQL encrypted leads.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDecrypt = async (id: string) => {
    try {
      const d = await fetchV15LeadDetail(id);
      setDetails((prev) => ({ ...prev, [id]: d }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to decrypt enquiry.');
    }
  };

  const handleStage = async (id: string, stage: V15AdminLeadRow['stage']) => {
    try {
      await followV15Lead(id, stage);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update stage.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this encrypted PostgreSQL lead and its queued outbox jobs?')) return;
    try {
      await deleteV15Lead(id);
      setDetails((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete lead.');
    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-3xl border border-[#264143]/20 bg-white shadow-2xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[#264143] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif font-bold text-sm sm:text-base text-[#264143]">
              PostgreSQL Encrypted Leads (V15)
            </h3>
            <p className="text-xs text-[#264143]/70">
              {total} encrypted record{total !== 1 ? 's' : ''} • Decrypted only on demand in memory
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="px-3 py-1.5 rounded-xl border border-[#E7E3DC] bg-[#FAF8F5] hover:bg-white text-xs font-semibold text-[#264143] inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
          {error}
        </div>
      )}

      {jobs.length > 0 && (
        <div className="flex flex-wrap gap-2 text-[11px]">
          {jobs.map((j, idx) => (
            <span
              key={`${j.kind}-${j.recipient_slot}-${j.state}-${idx}`}
              className="px-2.5 py-1 rounded-full bg-[#FAF8F5] border border-[#E7E3DC] font-mono text-[#264143]"
            >
              {j.kind}
              {j.recipient_slot ? ` (${j.recipient_slot})` : ''}: {j.state} × {j.n}
            </span>
          ))}
        </div>
      )}

      {!error && rows.length === 0 && !loading && (
        <p className="text-xs text-[#264143]/60">No V15 PostgreSQL leads recorded yet.</p>
      )}

      {rows.length > 0 && (
        <div className="space-y-2.5">
          {rows.map((r) => {
            const d = details[r.id];
            return (
              <div
                key={r.id}
                className="p-3.5 rounded-2xl border border-[#E7E3DC] bg-[#FAF8F5] flex flex-col gap-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#264143]/80">
                    <strong className="text-[#264143]">#{r.id.slice(0, 8)}</strong>
                    <span>•</span>
                    <span>{r.category}</span>
                    <span>•</span>
                    <span>{r.topic}</span>
                    <span>•</span>
                    <span>{r.source}</span>
                    <span>•</span>
                    <span>{new Date(Number(r.created)).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Stage for ${r.id.slice(0, 8)}`}
                      value={r.stage}
                      onChange={(e) =>
                        void handleStage(r.id, e.target.value as V15AdminLeadRow['stage'])
                      }
                      className="px-2 py-1 rounded-lg border border-[#E7E3DC] bg-white text-xs text-[#264143]"
                    >
                      <option value="new">new</option>
                      <option value="contacted">contacted</option>
                      <option value="qualified">qualified</option>
                      <option value="closed">closed</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleDecrypt(r.id)}
                      className="px-2.5 py-1 rounded-lg bg-[#264143] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                    >
                      <Eye className="w-3 h-3" />
                      <span>{d ? 'Decrypted' : 'Decrypt enquiry'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(r.id)}
                      className="p-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50"
                      aria-label={`Delete ${r.id.slice(0, 8)}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                {d && (
                  <div className="p-2.5 rounded-xl bg-white border border-[#E7E3DC] text-xs text-[#264143] space-y-1">
                    <div>
                      <strong>{d.name}</strong> · {d.email}
                      {d.phone ? ` · ${d.phone}` : ''}
                      {d.organisation ? ` · ${d.organisation}` : ''}
                    </div>
                    {d.message && <p className="text-[#264143]/80">{d.message}</p>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
