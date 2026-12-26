import { id, safeErrorCode } from './security.mjs'

export const RECIPIENT_SLOTS = Object.freeze(['recipient_1', 'recipient_2'])

export async function enqueue(
  q,
  kind,
  subject,
  recipientSlot = '',
  idempotencyKey = `${kind}:${subject}:${recipientSlot || 'default'}`,
  now = Date.now(),
) {
  await q(
    'insert into outbox(id,kind,subject,recipient_slot,idempotency_key,state,attempts,due,locked_until,created) values($1,$2,$3,$4,$5,$6,0,$7,0,$7) on conflict(idempotency_key) do nothing',
    [id(), kind, subject, recipientSlot, idempotencyKey, 'pending', now],
  )
}

export async function enqueueMailPair(q, leadId, now = Date.now()) {
  for (const slot of RECIPIENT_SLOTS) {
    await enqueue(q, 'mail', leadId, slot, `mail:${leadId}:${slot}`, now)
  }
}

// All three lead jobs are inserted together inside the lead's database transaction.
export async function enqueueLeadOutbox(q, leadId, now = Date.now()) {
  await q(
    `insert into outbox(id,kind,subject,recipient_slot,idempotency_key,state,attempts,due,locked_until,created)
     values($1,'mail',$4,$5,$6,'pending',0,$10,0,$10),
           ($2,'mail',$4,$7,$8,'pending',0,$10,0,$10),
           ($3,'lead-created',$4,'',$9,'pending',0,$10,0,$10)
     on conflict(idempotency_key) do nothing`,
    [id(), id(), id(), leadId, RECIPIENT_SLOTS[0], `mail:${leadId}:${RECIPIENT_SLOTS[0]}`,
      RECIPIENT_SLOTS[1], `mail:${leadId}:${RECIPIENT_SLOTS[1]}`, `lead-created:${leadId}`, now],
  )
}

// On Netlify Functions v2, keep the durable outbox drain alive without delaying HTTP.
// On older/local contexts, await the same task instead of dropping notifications.
export async function deferOutboxWork(context, task, onError = () => {}) {
  const pending = Promise.resolve().then(task).catch(err => { try { onError(err) } catch {} })
  if (typeof context?.waitUntil === 'function') {
    try { context.waitUntil(pending); return } catch { /* fallback to awaiting the same work */ }
  }
  await pending
}

export function createRateLimiter(maxPerMin = 60) {
  const hits = []
  return (now = Date.now()) => {
    while (hits.length && hits[0] <= now - 60000) hits.shift()
    if (hits.length >= maxPerMin) return false
    hits.push(now)
    return true
  }
}

export async function run(db, kind, send, now = Date.now(), opts = {}) {
  if (!send) return null
  const timeoutMs = Number(opts.timeoutMs || 10000)
  const leaseMs = Number(opts.leaseMs || 120000)
  const maxAttempts = Number(opts.maxAttempts || 6)
  if (opts.allow && !opts.allow(now)) return 'rate_limited'

  const [job] = await db.q(
    `update outbox
     set state='processing', locked_until=$1, attempts=attempts+1
     where id=(
       select id from outbox
       where (state='pending' or (state='processing' and locked_until<=$3))
         and kind=$2 and due<=$3 and locked_until<=$3
       order by due asc, recipient_slot asc, id asc
       limit 1
       for update skip locked
     )
     returning *`,
    [now + leaseMs, kind, now],
  )
  if (!job) return null

  if (kind === 'mail') {
    const existing = await db.q('select idempotency_key from mail_dispatches where idempotency_key=$1', [job.idempotency_key])
    if (existing.length) {
      await db.q(
        "update outbox set state='sent', locked_until=0, sent_at=coalesce(sent_at,$1), last_error='' where id=$2 and attempts=$3",
        [now, job.id, job.attempts],
      )
      return 'deduped'
    }
  }

  let state = 'sent'
  let errCode = ''
  let timeoutHandle
  try {
    await Promise.race([
      send({
        id: job.id,
        subject: job.subject,
        kind: job.kind,
        recipientSlot: job.recipient_slot,
        idempotencyKey: job.idempotency_key,
      }),
      new Promise((_, reject) => { timeoutHandle = setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'MAIL_TIMEOUT' })), timeoutMs) }),
    ])
  } catch (err) {
    errCode = safeErrorCode(err)
    state = job.attempts >= maxAttempts ? 'dead' : 'pending'
  } finally {
    if (timeoutHandle) clearTimeout(timeoutHandle)
  }

  const nextDue = state === 'sent' ? now : now + Math.min(3600000, 30000 * 2 ** job.attempts)
  await db.tx(async (q) => {
    if (state === 'sent' && kind === 'mail') {
      await q(
        'insert into mail_dispatches(idempotency_key,subject,recipient_slot,sent_at) values($1,$2,$3,$4) on conflict(idempotency_key) do nothing',
        [job.idempotency_key, job.subject, job.recipient_slot, now],
      )
    }
    await q(
      "update outbox set state=$1, due=$2, locked_until=0, sent_at=case when $1='sent' then $5 else sent_at end, last_error=$6 where id=$3 and attempts=$4",
      [state, nextDue, job.id, job.attempts, now, errCode],
    )
  })

  return state
}

export async function processBatch(db, kind, send, opts = {}) {
  if (!send) return { processed: 0, skipped: true }
  const maxJobs = Math.max(1, Number(opts.maxJobs || 10))
  const allow = createRateLimiter(Number(opts.rateLimitPerMin || 60))
  let processed = 0
  const started = Date.now()
  const budget = Number(opts.timeBudgetMs || 0)
  const perJob = Number(opts.timeoutMs || 10000)
  for (let i = 0; i < maxJobs; i++) {
    // Avoid claiming a fresh lease when the function cannot finish its send.
    if (budget > 0 && Date.now() - started + perJob > budget) break
    const res = await run(db, kind, send, Date.now(), { ...opts, allow })
    if (!res || res === 'rate_limited') break
    processed++
  }
  return { processed, skipped: false }
}

export async function transport(c) {
  // Fail closed in Deploy Previews and non-approved environments
  if (!c.mailApproved) return null
  const e = c.env
  if (!e.SMTP_HOST || !e.SMTP_USER || !e.SMTP_PASSWORD) throw Error('Mail configuration incomplete')
  const port = Number(e.SMTP_PORT || 465)
  const mail = (await import('nodemailer')).default.createTransport({
    host: e.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: e.SMTP_USER, pass: e.SMTP_PASSWORD },
    connectionTimeout: 10000,
    socketTimeout: 10000,
  })
  return async (j) => {
    const to = c.recipients[j.recipientSlot]
    if (!to) throw Object.assign(new Error('invalid_slot'), { code: 'INVALID_RECIPIENT_SLOT' })
    const result = await mail.sendMail({
      from: e.SMTP_USER,
      to,
      messageId: `<${j.idempotencyKey}@kaiprakriti.com>`,
      headers: { 'X-Idempotency-Key': j.idempotencyKey },
      subject: 'New Kai Prakriti enquiry',
      text: `Sign in to the protected dashboard for enquiry ${j.subject}`,
    })
    if (!result.accepted || !result.accepted.length) throw Object.assign(new Error('rejected'), { code: 'SMTP_REJECTED' })
  }
}
