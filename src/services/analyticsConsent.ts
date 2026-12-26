export type AnalyticsConsent = 'unset' | 'granted' | 'denied';
export const ANALYTICS_CHOICE_KEY = 'kp-analytics-consent-v1';
export const ANALYTICS_CONSENT_CHANGED = 'kp-analytics-consent-change';
const TTL = 180 * 86400000;
let memoryDenied = false;

export function decodeAnalyticsConsent(raw: string | null, now = Date.now()): AnalyticsConsent {
  try {
    const v = JSON.parse(raw || 'null');
    if (v?.version !== 1 || !['granted', 'denied'].includes(v.choice) ||
        !Number.isFinite(v.expiresAt) || v.expiresAt <= now || v.expiresAt > now + TTL) return 'unset';
    return v.choice;
  } catch { return 'unset'; }
}
export function getAnalyticsConsent(): AnalyticsConsent {
  if (typeof window === 'undefined') return 'unset';
  if (memoryDenied) return 'denied';
  try { return decodeAnalyticsConsent(window.localStorage.getItem(ANALYTICS_CHOICE_KEY)); } catch { return 'unset'; }
}
export function analyticsConsentGranted() { return getAnalyticsConsent() === 'granted'; }

/** Preference only, no visitor identifier or cookie values kept by Kai Prakriti. */
export function setAnalyticsConsent(choice: 'granted' | 'denied'): boolean {
  let saved = false;
  try {
    window.localStorage.setItem(ANALYTICS_CHOICE_KEY, JSON.stringify({version:1,choice,expiresAt:Date.now()+TTL}));
    saved = true;
  } catch { if (choice === 'denied') { try { window.localStorage.removeItem(ANALYTICS_CHOICE_KEY); } catch {} } }
  memoryDenied = choice === 'denied' || !saved;
  if (choice === 'denied' || !saved) {
    // Explicitly disable measurement before any subsequent queued event.
    (window as Window & {'ga-disable-G-KKZN6CKBR3'?:boolean})['ga-disable-G-KKZN6CKBR3'] = true;
  }
  window.dispatchEvent(new Event(ANALYTICS_CONSENT_CHANGED));
  return saved;
}
export function resetConsentFromOtherTab() { memoryDenied = false; }

/** Expire only known first-party GA cookies; never read visitors' cookies or touch auth. */
export function expireKnownAnalyticsCookies(doc: Pick<Document,'cookie'>, host: string) {
  if (!['kaiprakriti.com','www.kaiprakriti.com'].includes(host)) return;
  for (const name of ['_ga','_ga_KKZN6CKBR3']) {
    for (const domain of ['', '; Domain=kaiprakriti.com', '; Domain=' + host]) {
      try { doc.cookie = name + '=; Max-Age=0; Path=/; SameSite=Lax; Secure' + domain; } catch { /* blocked cookie storage */ }
    }
  }
}
