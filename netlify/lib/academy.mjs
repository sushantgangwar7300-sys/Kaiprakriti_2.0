import { z } from 'zod'
import { requireOk as ok, id, mac, same, digest } from './security.mjs'
import { audit } from './db.mjs'
import { enqueue } from './jobs.mjs'

const slug = z.string().regex(/^[a-z0-9-]{1,60}$/)
const title = z.string().trim().min(2).max(140)
const lesson = z.strictObject({ id: slug, title, file: z.string().regex(/^[a-zA-Z0-9_-]{1,120}\.(pdf|mp4)$/) })
const draft = z.strictObject({ id: slug, title, modules: z.array(z.strictObject({ title, lessons: z.array(lesson).min(1) })).min(1) })

export const sign = (k, event) => {
  const body = JSON.stringify(event)
  return { body, signature: mac(k, body) }
}

export async function webhook(db, k, body, sig) {
  ok(same(mac(k, body), sig || ''), 403)
  const e = z.strictObject({ event: z.uuid(), attempt: z.uuid(), time: z.int(), state: z.enum(['paid', 'failed']) }).parse(JSON.parse(body))
  ok(Math.abs(Date.now() - e.time) < 300000, 403)
  return db.tx(async (q) => {
    const fp = digest(e.attempt + e.state)
    const [a] = await q('select * from attempts where id=$1 for update', [e.attempt])
    ok(a, 404)
    if (!(await q('insert into receipts values($1,$2,$3) on conflict do nothing returning event', [e.event, fp, Date.now()])).length) {
      ok((await q('select fingerprint from receipts where event=$1', [e.event]))[0].fingerprint === fp, 409)
      return { duplicate: true }
    }
    ok(a.state === 'pending', 409)
    await q('update attempts set state=$1 where id=$2', [e.state, a.id])
    await q("update orders set state=$1 where id=$2 and state<>'paid'", [e.state, a.order_id])
    await audit(q, 'sandbox', e.state, a.order_id)
    await enqueue(q, 'order-' + e.state, a.order_id, '', `order-${e.state}:${a.order_id}`)
    return { state: e.state }
  })
}

export async function academy(db, c, u, path, b) {
  const role = (...r) => ok(r.includes(u.role), 403)
  if (path === 'catalog') {
    role('admin', 'editor')
    return db.q('select * from courses order by title')
  }
  if (path === 'draft') {
    role('admin', 'editor')
    const d = draft.parse(b)
    const ls = d.modules.flatMap((m) => m.lessons.map((l) => l.id))
    ok(new Set(ls).size === ls.length)
    return db.tx(async (q) => {
      const [r] = await q(
        "insert into courses values($1,$2,'draft',1,$3) on conflict(id) do update set title=$2,state='draft',revision=courses.revision+1,modules=$3 where courses.state!='published' returning revision",
        [d.id, d.title, JSON.stringify(d.modules)],
      )
      ok(r, 409)
      await audit(q, u.id, path, d.id)
      return r
    })
  }
  if (path === 'review' || path === 'publish') {
    role(...(path === 'publish' ? ['admin'] : ['editor', 'admin']))
    const d = z.strictObject({ id: slug, revision: z.int() }).parse(b)
    return db.tx(async (q) => {
      const [r] = await q('update courses set state=$1 where id=$2 and state=$3 and revision=$4 returning state', [
        path === 'publish' ? 'published' : 'review',
        d.id,
        path === 'publish' ? 'review' : 'draft',
        d.revision,
      ])
      ok(r, 409)
      await audit(q, u.id, path, d.id)
      return r
    })
  }
  role('student')
  if (path === 'courses') {
    return db.q(
      "select c.id,c.title,o.state,o.id as reservation from courses c left join orders o on o.course=c.id and o.account=$1 where c.state='published'",
      [u.id],
    )
  }
  if (path === 'reserve') {
    ok(!c.prod, 403)
    return db.tx(async (q) => {
      const [o] = await q(
        "insert into orders select $1,$2,id,revision,'reserved',$3 from courses where id=$4 and state='published' on conflict(account,course,revision) do update set course=excluded.course returning *",
        [id(), u.id, Date.now(), slug.parse(b.course)],
      )
      ok(o, 404)
      return o
    })
  }
  const order = z.uuid().parse(b.order)
  if (path === 'checkout') {
    ok(!c.prod, 403)
    return db.tx(async (q) => {
      const [o] = await q('select * from orders where account=$1 and id=$2 for update', [u.id, order])
      ok(o, 403)
      const request = z.uuid().parse(b.request)
      const [prev] = await q('select * from attempts where request=$1 and order_id=$2', [request, order])
      if (prev) return prev
      ok(o.state !== 'paid', 409)
      const [pending] = await q("select * from attempts where order_id=$1 and state='pending'", [order])
      if (pending) return pending
      return (await q("insert into attempts values($1,$2,'pending',$3) returning *", [id(), order, request]))[0]
    })
  }
  if (path === 'simulate') {
    ok(!c.prod, 403)
    const attempt = z.uuid().parse(b.attempt)
    ok(
      (
        await db.q('select 1 from orders o join attempts a on a.order_id=o.id where o.account=$1 and o.id=$2 and a.id=$3', [
          u.id,
          order,
          attempt,
        ])
      ).length,
      403,
    )
    const s = sign(c.keys.hook, { event: id(), attempt, time: Date.now(), state: b.state })
    return webhook(db, c.keys.hook, s.body, s.signature)
  }
  const [course] = await db.q(
    "select modules from courses c join orders o on c.id=o.course and c.revision=o.revision where o.id=$1 and o.account=$2 and o.state='paid' and c.state='published'",
    [order, u.id],
  )
  ok(course, 403)
  const lessons = course.modules.flatMap((m) => m.lessons)
  if (path === 'lessons') {
    return {
      modules: course.modules.map((m) => ({ title: m.title, lessons: m.lessons.map(({ id, title }) => ({ id, title })) })),
      done: (await db.q('select lesson from progress where order_id=$1', [order])).map((r) => r.lesson),
    }
  }
  const l = lessons.find((x) => x.id === b.lesson)
  ok(l, 404)
  if (path === 'media') return l.file
  ok(path === 'progress', 404)
  return db.tx(async (q) => {
    await q('select id from orders where id=$1 for update', [order])
    await q('insert into progress values($1,$2) on conflict do nothing', [order, l.id])
    const complete = (await q('select lesson from progress where order_id=$1', [order])).length === lessons.length
    if (complete && (await q('insert into certificates values($1,$2,$3) on conflict do nothing returning id', [id(), order, Date.now()])).length) {
      await audit(q, u.id, 'completion-record', order)
    }
    return { complete }
  })
}
