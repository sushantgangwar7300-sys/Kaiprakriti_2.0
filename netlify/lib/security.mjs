import crypto from 'node:crypto'
import { promisify } from 'node:util'

export const id = () => crypto.randomUUID()
export const random = () => crypto.randomBytes(32).toString('base64url')
export const digest = (s) => crypto.createHash('sha256').update(s).digest('base64url')
export const mac = (key, s) => crypto.createHmac('sha256', key).update(s).digest('base64url')

export function same(a, b) {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

export function requireOk(value, status = 400) {
  if (!value) throw Object.assign(new Error('refused'), { status })
}

export function safeErrorCode(err) {
  if (!err) return 'ERR_UNKNOWN'
  if (typeof err.code === 'string' && /^[A-Z0-9_]{1,40}$/i.test(err.code)) return err.code
  if (typeof err.name === 'string' && /^[A-Za-z0-9_]{1,40}$/.test(err.name)) return err.name
  return 'ERR_INTERNAL'
}

const SIMPLE_EMAIL = /^[^\s@<>()[\]\\,;:\s"]+@[^\s@<>()[\]\\,;:\s"]+\.[^\s@<>()[\]\\,;:\s"]{2,}$/

export function parseRecipients(env = process.env, strict = false) {
  const raw1 = typeof env.NOTIFY_RECIPIENT_1 === 'string' ? env.NOTIFY_RECIPIENT_1.trim() : ''
  const raw2 = typeof env.NOTIFY_RECIPIENT_2 === 'string' ? env.NOTIFY_RECIPIENT_2.trim() : ''
  if (strict) {
    if (!raw1 || !raw2) throw Error('Missing NOTIFY_RECIPIENT_1 or NOTIFY_RECIPIENT_2')
    if (!SIMPLE_EMAIL.test(raw1) || !SIMPLE_EMAIL.test(raw2)) throw Error('Invalid notification recipient format')
    if (raw1.toLowerCase() === raw2.toLowerCase()) throw Error('Notification recipients must be distinct')
    return Object.freeze({ recipient_1: raw1, recipient_2: raw2 })
  }
  const r1 = raw1 || 'notify-1@kaiprakriti.invalid'
  const r2 = raw2 || 'notify-2@kaiprakriti.invalid'
  if (!SIMPLE_EMAIL.test(r1) || !SIMPLE_EMAIL.test(r2)) throw Error('Invalid notification recipient format')
  if (r1.toLowerCase() === r2.toLowerCase()) throw Error('Notification recipients must be distinct')
  return Object.freeze({ recipient_1: r1, recipient_2: r2 })
}

export function fresh() {
  return { active: 'k1', fields: { k1: random() }, backup: random(), session: random(), hook: random() }
}

export function checkKeys(k) {
  const all = [...Object.values(k.fields), k.backup, k.session, k.hook]
  if (
    !/^[a-z0-9_-]{1,32}$/.test(k.active) ||
    !Object.hasOwn(k.fields, k.active) ||
    new Set(all).size !== all.length ||
    all.some((s) => typeof s !== 'string' || Buffer.from(s, 'base64url').length !== 32)
  ) {
    throw Error('Invalid or duplicate keys')
  }
}

export function settings(env = process.env, runtimeContext = undefined) {
  // Detect hosted Netlify / Lambda runtime even when build-time CONTEXT / NETLIFY vars are absent at function runtime.
  const isHosted =
    Boolean(
      env.NETLIFY ||
        env.CONTEXT ||
        env.SITE_ID ||
        env.URL ||
        env.AWS_LAMBDA_FUNCTION_NAME ||
        env.LAMBDA_TASK_ROOT ||
        env.NETLIFY_DATABASE_URL ||
        env.NETLIFY_DB_URL ||
        runtimeContext?.deploy?.context ||
        runtimeContext?.site?.id,
    ) && env.NETLIFY_LOCAL !== 'true'

  const contextName =
    runtimeContext?.deploy?.context ||
    env.KAI_CONTEXT ||
    env.CONTEXT ||
    (isHosted ? 'deploy-preview' : env.NODE_ENV === 'production' ? 'production' : 'development')

  const isProdContext = contextName === 'production'
  const strict = isHosted || env.NODE_ENV === 'production'

  let keys
  if (strict) {
    // Fail closed in any hosted or production environment: never fall back to ephemeral keys.
    if (!env.KAI_KEYS) throw Error('Missing KAI_KEYS')
    keys = JSON.parse(env.KAI_KEYS)
  } else {
    keys = env.KAI_KEYS ? JSON.parse(env.KAI_KEYS) : fresh()
  }
  checkKeys(keys)

  const recipients = parseRecipients(env, strict)
  const originCandidates = [
    env.PUBLIC_ORIGIN,
    env.DEPLOY_PRIME_URL,
    env.URL,
    runtimeContext?.site?.url,
  ]
    .filter((v) => typeof v === 'string' && v.trim().length > 0)
    .map((v) => new URL(v.trim()).origin)

  if (!strict && originCandidates.length === 0) {
    originCandidates.push('http://127.0.0.1:4194', 'http://localhost:4194', 'http://127.0.0.1:3000')
  }

  return {
    prod: isProdContext,
    strict,
    isHosted,
    context: contextName,
    mailApproved: isProdContext && env.MAIL_ENABLED === 'approved',
    keys,
    recipients,
    origins: Array.from(new Set(originCandidates)),
    env,
  }
}

export function seal(payload, aad, k) {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(k, 'base64url'), iv)
  cipher.setAAD(Buffer.from(aad))
  return Buffer.concat([iv, cipher.update(JSON.stringify(payload)), cipher.final(), cipher.getAuthTag()]).toString('base64')
}

export function open(box, aad, k) {
  const b = Buffer.from(box, 'base64')
  const c = crypto.createDecipheriv('aes-256-gcm', Buffer.from(k, 'base64url'), b.subarray(0, 12))
  c.setAAD(Buffer.from(aad))
  c.setAuthTag(b.subarray(-16))
  return JSON.parse(Buffer.concat([c.update(b.subarray(12, -16)), c.final()]).toString())
}

const scrypt = promisify(crypto.scrypt)
export async function hash(pass, salt = random()) {
  requireOk(typeof pass === 'string' && pass.length >= 15 && pass.length <= 128)
  const key = await scrypt(pass, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 })
  return salt + '.' + key.toString('base64url')
}

export async function verify(pass, saved) {
  if (!saved || typeof saved !== 'string' || !saved.includes('.')) return false
  const calculated = await hash(pass, saved.split('.')[0])
  return same(calculated, saved)
}
