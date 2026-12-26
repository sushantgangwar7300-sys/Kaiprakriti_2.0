import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { id, seal, open, requireOk, hash } from './security.mjs'

const LIB_DIR = path.dirname(fileURLToPath(import.meta.url))
const MIGRATIONS_DIR = path.resolve(LIB_DIR, '../database/migrations')
const MIGRATIONS = ['202612260001_v14_base.sql', '202612260002_v15_outbox.sql', '202612260003_v15_ga4_oauth.sql']

let cachedPool = null
let cachedDsn = null

async function resolveConnectionString(env) {
  if (env.NETLIFY_DATABASE_URL || env.NETLIFY_DB_URL || env.DATABASE_URL) {
    return env.NETLIFY_DATABASE_URL || env.NETLIFY_DB_URL || env.DATABASE_URL
  }
  try {
    const { getConnectionString } = await import('@netlify/database')
    const url = getConnectionString()
    if (url) return url
  } catch {
    // Fallback handled below
  }
  return ''
}

export async function database(c, options = {}) {
  const wrap = (d) => async (sql, args = []) => (await d.query(sql, args)).rows

  if (options.memory) {
    const { PGlite } = await import('@electric-sql/pglite')
    const mem = new PGlite()
    const tx = (fn) => mem.transaction((d) => fn(wrap(d)))
    const q = wrap(mem)
    const migrate = () =>
      tx(async (sqlRun) => {
        for (const file of MIGRATIONS) {
          const text = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')
          for (const stmt of text.split(';')) {
            if (stmt.trim()) await sqlRun(stmt)
          }
        }
      })
    await migrate()
    return { tx, q, close: () => mem.close(), migrate }
  }

  const dsn = await resolveConnectionString(c.env)
  if (!dsn) throw Error('Database connection string missing')

  const { Pool } = await import('pg')
  if (!cachedPool || cachedDsn !== dsn) {
    const maxPool = Math.min(Math.max(Number(c.env.PG_POOL_MAX || 5), 1), 10)
    const ssl =
      c.env.PG_SSL_DISABLE === 'true'
        ? false
        : c.env.PG_CA
          ? { ca: fs.readFileSync(c.env.PG_CA), rejectUnauthorized: true }
          : { rejectUnauthorized: true }

    cachedPool = new Pool({
      connectionString: dsn,
      ssl,
      max: maxPool,
      min: 0,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 5000,
      statement_timeout: 10000,
      query_timeout: 10000,
    })
    cachedDsn = dsn
  }

  const pool = cachedPool
  const tx = async (fn) => {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const res = await fn(wrap(client))
      await client.query('COMMIT')
      return res
    } catch (e) {
      await client.query('ROLLBACK')
      throw e
    } finally {
      client.release()
    }
  }

  const migrate = () =>
    tx(async (sqlRun) => {
      for (const file of MIGRATIONS) {
        const text = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8')
        for (const stmt of text.split(';')) {
          if (stmt.trim()) await sqlRun(stmt)
        }
      }
    })

  return {
    tx,
    q: wrap(pool),
    close: async () => {
      if (cachedPool === pool) {
        cachedPool = null
        cachedDsn = null
      }
      await pool.end()
    },
    migrate,
  }
}

export async function healthCheck(db, timeoutMs = 2000) {
  await Promise.race([
    db.q('SELECT 1 AS ok'),
    new Promise((_, reject) => setTimeout(() => reject(Object.assign(new Error('timeout'), { code: 'DB_TIMEOUT' })), timeoutMs)),
  ])
  return true
}

export const audit = (q, actor, action, subject) =>
  q('insert into history values($1,$2,$3,$4,$5)', [id(), Date.now(), actor, action, subject])

export async function createAccount(db, login, pass, role) {
  requireOk(/^[a-z0-9_-]{3,48}$/.test(login))
  const ph = await hash(pass)
  await db.tx(async (q) => {
    const uid = id()
    await q('insert into accounts(id,login,passhash,role) values($1,$2,$3,$4)', [uid, login, ph, role])
    await audit(q, 'operator', 'create-' + role, uid)
  })
}

const tables = [
  'accounts',
  'courses',
  'leads',
  'history',
  'outbox',
  'mail_dispatches',
  'events',
  'orders',
  'attempts',
  'receipts',
  'progress',
  'certificates',
  'ga4_connections',
]

export async function backup(db, k) {
  return db.tx(async (q) => {
    await q('set transaction isolation level repeatable read')
    const data = {}
    for (const t of tables) data[t] = await q('select * from ' + t)
    return seal(data, 'kai-v15', k.backup)
  })
}

export function restore(db, k, box) {
  const data = open(box, 'kai-v15', k.backup)
  return db.tx(async (q) => {
    for (const l of data.leads) open(l.sealed, l.id, k.fields[l.kid])
    for (const g of data.ga4_connections || []) open(g.sealed, g.property_id, k.fields[g.kid])
    for (const t of tables) {
      requireOk(!(await q('select 1 from ' + t + ' limit 1')).length)
      const rows = data[t] || []
      if (rows.length) {
        await q('insert into ' + t + ' select * from jsonb_populate_recordset(null::' + t + ',$1::jsonb)', [JSON.stringify(rows)])
      }
    }
  })
}

export async function maintain(db, k, days) {
  requireOk(Number.isInteger(days) && days > 0)
  await db.tx(async (q) => {
    const now = Date.now()
    await q('delete from sessions where expires<$1', [now])
    await q('delete from throttle where expires<$1', [now])
    for (const l of await q('select * from leads where created<$1 or kid<>$2 for update', [now - days * 86400000, k.active])) {
      if (Number(l.created) < now - days * 86400000) {
        await q('delete from mail_dispatches where subject=$1', [l.id])
        await q('delete from outbox where subject=$1', [l.id])
        await q('delete from leads where id=$1', [l.id])
        await audit(q, 'system', 'expired', l.id)
      } else {
        await q('update leads set kid=$1,sealed=$2 where id=$3', [
          k.active,
          seal(open(l.sealed, l.id, k.fields[l.kid]), l.id, k.fields[k.active]),
          l.id,
        ])
      }
    }
    await q('delete from ga4_oauth_states where expires<$1', [now])
    for (const g of await q('select * from ga4_connections where kid<>$1 for update', [k.active])) {
      await q('update ga4_connections set kid=$1,sealed=$2 where property_id=$3', [
        k.active,
        seal(open(g.sealed, g.property_id, k.fields[g.kid]), g.property_id, k.fields[k.active]),
        g.property_id,
      ])
    }
  })
}
