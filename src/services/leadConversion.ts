import type { V15LeadResponse } from './v15Api';
import { analyticsConsentGranted } from './analyticsConsent';

const GA_STREAM = 'G-KKZN6CKBR3';
const ORIGINS = new Set(['https://kaiprakriti.com', 'https://www.kaiprakriti.com']);
const SOURCES = new Set(['/', '/contact', '/academy', '/academy/cbam']);
const CATEGORIES = new Set(['general', 'advisory', 'academy']);
const TOPICS = new Set(['general', 'cbam', 'ghg', 'brsr', 'esg']);

type LeadResult = Pick<V15LeadResponse, 'saved' | 'deduplicated'>;
type LeadCategory = { category: string; topic: string; source: string };
type Gtag = (...args: unknown[]) => void;
type ConversionContext = {
  productionBuild: boolean;
  origin: string;
  pathname: string;
  consent: boolean;
  gtag?: Gtag;
};

/**
 * A conversion means successful NEW server persistence, not a submit click.
 * Keep this payload explicit; never pass form data, lead IDs, visit context,
 * free text, actual referrer, or query strings to Google Analytics.
 */
export function emitLeadConversion(
  result: LeadResult,
  details: LeadCategory,
  context: ConversionContext,
): boolean {
  if (result.saved !== true || result.deduplicated !== false ||
      context.consent !== true || context.productionBuild !== true ||
      !ORIGINS.has(context.origin) || typeof context.gtag !== 'function') return false;

  const { category, topic, source } = details;
  const path = context.pathname.replace(/\/+$/, '') || '/';
  if (!SOURCES.has(source) || path !== source || !CATEGORIES.has(category) || !TOPICS.has(topic)) return false;
  if (source === '/contact' ? topic !== 'general' : category !== 'academy' || topic === 'general') return false;

  try {
    context.gtag('event', 'generate_lead', {
      send_to: GA_STREAM,
      lead_source: 'website_form',
      lead_category: category,
      lead_topic: topic,
      page_path: source,
      page_location: context.origin + source,
      page_referrer: '',
      ignore_referrer: true,
      page_title: 'Kai Prakriti enquiry',
    });
    return true;
  } catch {
    // An unavailable/blocked tag must never interrupt lead persistence or confirmation.
    return false;
  }
}

/** Explicit opt-in for this successful enquiry only, independent of site journey sharing. */
export function reportLeadConversion(result: LeadResult, details: LeadCategory, consent: boolean): boolean {
  if (consent !== true || typeof window === 'undefined' || !analyticsConsentGranted()) return false;
  const browser = window as Window & { gtag?: Gtag };
  return emitLeadConversion(result, details, {
    productionBuild: import.meta.env?.PROD === true,
    origin: browser.location.origin,
    pathname: browser.location.pathname,
    consent,
    gtag: browser.gtag,
  });
}