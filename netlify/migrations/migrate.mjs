import { database } from '../lib/db.mjs'
import { settings } from '../lib/security.mjs'

// Explicit isolated-preview migration runner.
// Uses NETLIFY_DATABASE_URL / DATABASE_URL from the caller's environment only.
// Never hardcodes credentials and never connects to production unless explicitly pointed there by an authorized operator.
const c = settings(process.env)
const db = await database(c)
try {
  await db.migrate()
  console.log('Migrations applied successfully')
} finally {
  await db.close()
}
