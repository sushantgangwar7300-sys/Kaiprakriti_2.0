import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Mail, RefreshCw } from 'lucide-react';

type NotificationState = 'checking' | 'configured' | 'disabled' | 'unavailable';

interface HealthPayload {
  ok?: boolean;
  context?: string;
  mailActive?: boolean;
}

export const V15NotificationStatusBanner: React.FC = () => {
  const [state, setState] = useState<NotificationState>('checking');
  const [contextLabel, setContextLabel] = useState<string>('');

  const checkHealth = useCallback(async () => {
    setState('checking');
    try {
      const res = await fetch('/health', { cache: 'no-store' });
      if (!res.ok) {
        setState('unavailable');
        setContextLabel('');
        return;
      }
      const data = (await res.json()) as HealthPayload;
      if (!data || data.ok !== true) {
        setState('unavailable');
        setContextLabel('');
        return;
      }
      setContextLabel(typeof data.context === 'string' ? data.context : '');
      if (data.mailActive === true) {
        setState('configured');
      } else {
        setState('disabled');
      }
    } catch {
      setState('unavailable');
      setContextLabel('');
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  const badgeText =
    state === 'configured'
      ? 'Gmail notifications configured — two recipients'
      : state === 'disabled'
        ? `Notifications disabled${contextLabel ? ` (${contextLabel})` : ''}`
        : state === 'unavailable'
          ? 'Notification status unavailable'
          : 'Checking notification status…';

  const isConfigured = state === 'configured';
  const isUnavailable = state === 'unavailable';

  return (
    <div
      data-testid="v15-notification-banner"
      className={`p-4 sm:p-5 rounded-3xl border transition-all shadow-2xs ${
        isConfigured
          ? 'bg-gradient-to-r from-[#3E6B48]/10 via-white to-[#3E6B48]/5 border-[#3E6B48]/30'
          : isUnavailable
            ? 'bg-gradient-to-r from-[#D96846]/10 via-[#FAF8F5] to-white border-[#D96846]/30'
            : 'bg-gradient-to-r from-[#264143]/5 via-[#FAF8F5] to-white border-[#E7E3DC]'
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-2xs ${
              isConfigured
                ? 'bg-[#3E6B48] text-white'
                : isUnavailable
                  ? 'bg-[#D96846] text-white'
                  : 'bg-[#264143] text-white'
            }`}
          >
            <Mail className="w-5 h-5" />
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-serif font-bold text-sm sm:text-base text-[#264143]">
                V15 Server Notification Status
              </span>
              <span
                role="status"
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-bold border ${
                  isConfigured
                    ? 'bg-[#3E6B48]/15 text-[#3E6B48] border-[#3E6B48]/30'
                    : isUnavailable
                      ? 'bg-[#D96846]/15 text-[#D96846] border-[#D96846]/30'
                      : 'bg-[#264143]/10 text-[#264143] border-[#264143]/20'
                }`}
              >
                {isConfigured ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <AlertCircle className="w-3 h-3" />
                )}
                <span>{badgeText}</span>
              </span>
            </div>
            <p className="text-xs text-[#264143]/75 leading-relaxed">
              {isConfigured
                ? 'Server-side SMTP outbox is configured for reference-only alerts to two private recipients. Check the PostgreSQL Encrypted Leads outbox counters below for actual per-lead delivery state; full lead details remain encrypted in PostgreSQL.'
                : state === 'disabled'
                  ? 'Server-side SMTP dispatch is inactive in this environment. Submitted leads are encrypted in PostgreSQL and outbox jobs remain queued without sending external email.'
                  : state === 'unavailable'
                    ? 'Unable to verify /health notification configuration. Check the PostgreSQL Encrypted Leads outbox counters below for queued or failed delivery jobs.'
                    : 'Verifying server notification configuration via /health…'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void checkHealth()}
            disabled={state === 'checking'}
            className="px-3 py-2 rounded-xl border border-[#E7E3DC] bg-white hover:bg-[#FAF8F5] text-xs font-semibold text-[#264143] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${state === 'checking' ? 'animate-spin' : ''}`} />
            <span>Check Status</span>
          </button>
        </div>
      </div>
    </div>
  );
};
