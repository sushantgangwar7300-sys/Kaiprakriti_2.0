import {getAnalyticsConsent, expireKnownAnalyticsCookies} from './analyticsConsent';
const STREAM = 'G-KKZN6CKBR3';
const ORIGINS = new Set(['https://kaiprakriti.com', 'https://www.kaiprakriti.com']);
const PATHS = new Set(['/', '/advisory', '/advisory/cbam', '/advisory/brsr', '/advisory/ghg-accounting',
  '/advisory/carbon-projects', '/advisory/esg-training', '/advisory/esg', '/academy', '/academy/cbam',
  '/insights', '/insights/cbam-buyer-request', '/insights/scope-3-purchases-freight',
  '/insights/workforce-reporting', '/insights/brsr-evidence', '/news', '/faqs', '/contact', '/about', '/privacy']);
type Gtag = (...args: unknown[]) => void;
type AnalyticsWindow = Window & { gtag?: Gtag; dataLayer?: unknown[]; 'ga-disable-G-KKZN6CKBR3'?: boolean };
const denied = {analytics_storage:'denied', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'};
const granted = {...denied,analytics_storage:'granted'};
let analyticsOn = false;
let lastPage = '';

/** Known public paths only; never report raw query strings, hashes or referrer paths. */
export function publicPageFields(origin: string, pathname: string, title: string, referrer: string, production: boolean, consent: boolean) {
  if (!production || !consent || !ORIGINS.has(origin) || !PATHS.has(pathname)) return null;
  let referringOrigin = '';
  try {
    const u = new URL(referrer);
    if (u.protocol === 'https:' || u.protocol === 'http:') referringOrigin = u.origin;
  } catch {}
  return { page_path: pathname, page_location: origin + pathname, page_title: title, page_referrer: referringOrigin };
}

/** Basic consent mode: no Google tag until the visitor explicitly allows analytics. */
export function trackPublicPage(pathname: string, title: string) {
  if (typeof window === 'undefined') return;
  const w = window as AnalyticsWindow;
  const consent = getAnalyticsConsent();
  const fields = publicPageFields(w.location.origin, pathname, title, document.referrer, import.meta.env?.PROD === true, consent === 'granted');
  if (!fields) {
    if (ORIGINS.has(w.location.origin)) {
      w['ga-disable-G-KKZN6CKBR3'] = true;
      if (consent !== 'granted') {
        if (analyticsOn && typeof w.gtag === 'function') {try{w.gtag('consent','update',denied)}catch{}}
        analyticsOn = false;
        expireKnownAnalyticsCookies(document,w.location.hostname);
      }
    }
    lastPage = '';
    return;
  }
  w['ga-disable-G-KKZN6CKBR3'] = false;
  if (typeof w.gtag !== 'function') {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer?.push(arguments); };
    w.gtag('consent', 'default', denied);
    w.gtag('consent', 'update', granted);
    analyticsOn = true;
    w.gtag('js', new Date());
    w.gtag('config', STREAM, { send_page_view: false, page_location: fields.page_location, page_referrer: fields.page_referrer,
      allow_google_signals:false, allow_ad_personalization_signals:false, cookie_expires:15552000, cookie_update:false });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + STREAM;
    document.head.appendChild(script);
  } else if (!analyticsOn) {
    w.gtag('consent','update',granted);
    analyticsOn = true;
  }
  if(lastPage === fields.page_location)return;
  lastPage = fields.page_location;
  try { w.gtag('event', 'page_view', fields); } catch { /* analytics must not break navigation */ }
}
