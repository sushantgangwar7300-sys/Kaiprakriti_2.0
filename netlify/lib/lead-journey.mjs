import { z } from 'zod'

// Deliberately coarse attribution: no full URLs, query strings, IPs, user agents,
// arbitrary hostnames (which can contain personal identifiers), or cross-session IDs.
const REFERRER_DOMAINS = new Set([
  'google.com', 'google.co.in', 'google.co.uk', 'bing.com', 'duckduckgo.com',
  'linkedin.com', 'facebook.com', 'instagram.com', 'youtube.com', 'reddit.com',
  't.co', 'x.com', 'whatsapp.com', 'wa.me', 'chatgpt.com',
])
export const JOURNEY_MAX_MS = 30 * 60 * 1000
const page = z.strictObject({ path: z.string().max(100), at: z.int().nonnegative() })
const action = z.strictObject({
  kind: z.enum(['contact_cta', 'academy_cta', 'form_submit']),
  path: z.string().max(100),
  target: z.string().max(100),
  at: z.int().nonnegative(),
})
const schema = z.strictObject({
  version: z.literal(1),
  consent: z.literal(true),
  device: z.enum(['mobile', 'desktop', 'unknown']),
  referrerKind: z.enum(['direct_or_unknown', 'internal', 'external']),
  referrerHost: z.string().max(100).optional(),
  landingPath: z.string().max(100),
  startedAt: z.int().nonnegative(),
  durationMs: z.int().nonnegative().max(JOURNEY_MAX_MS),
  pages: z.array(page).min(1).max(30),
  actions: z.array(action).min(1).max(30).optional(),
})

export function normalizeJourney(raw, receiptAt, countryCode, paths, submissionPath) {
  const result = schema.safeParse(raw)
  if (!result.success) return undefined
  const j = result.data
  const allowed = new Set(paths)
  const endedAt = j.startedAt + j.durationMs
  // Client timestamps are approximate, not audited identity/location evidence.
  if (Math.abs(endedAt - receiptAt) > 60_000 ||
      !allowed.has(j.landingPath) ||
      j.pages[0].path !== j.landingPath ||
      j.pages[0].at !== j.startedAt ||
      j.pages.at(-1).path !== submissionPath ||
      j.pages.some((p, i) => !allowed.has(p.path) || p.at < j.startedAt ||
        p.at > endedAt || (i > 0 && p.at < j.pages[i - 1].at))) return undefined
  // Navigation and submit actions are enum-only and restricted to known public routes.
  if (j.actions) {
    if (j.actions.at(-1).kind !== 'form_submit' || j.actions.some((a, i) =>
      !allowed.has(a.path) || !allowed.has(a.target) ||
      a.at < j.startedAt || a.at > endedAt || (i > 0 && a.at < j.actions[i - 1].at) ||
      (a.kind === 'contact_cta' && a.target !== '/contact') ||
      (a.kind === 'academy_cta' && !['/academy', '/academy/cbam'].includes(a.target)) ||
      (a.kind === 'form_submit' && (i !== j.actions.length - 1 || a.path !== submissionPath ||
        a.target !== submissionPath || a.at !== endedAt)))) return undefined
  }
  const referrerHost = j.referrerKind === 'external' && REFERRER_DOMAINS.has(j.referrerHost) ? j.referrerHost : undefined
  const country = typeof countryCode === 'string' && /^[A-Z]{2}$/.test(countryCode) &&
    !['XX', 'ZZ'].includes(countryCode) ? countryCode : undefined
  return {
    version: 1, device: j.device, referrerKind: j.referrerKind,
    ...(referrerHost ? { referrerHost } : {}),
    ...(country ? { country } : {}),
    landingPath: j.landingPath, startedAt: j.startedAt,
    durationMs: j.durationMs, pages: j.pages,
    ...(j.actions ? { actions: j.actions } : {}),
  }
}