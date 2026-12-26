import { settings } from '../lib/security.mjs'
import { database, createAccount } from '../lib/db.mjs'

// Safe production/preview admin bootstrap utility.
// Usage (in a trusted terminal with NETLIFY_DATABASE_URL & KAI_KEYS set, password piped via stdin):
//   echo "<15-128-char-unique-password>" | node netlify/database/bootstrap-admin.mjs <operator_handle> [admin|adviser|editor]
const [login, role = 'admin'] = process.argv.slice(2)
if (!login || !['admin', 'adviser', 'editor', 'student'].includes(role) || process.stdin.isTTY) {
  console.error('Usage: pipe 15-128 char password via stdin: node netlify/database/bootstrap-admin.mjs <handle> [role]')
  process.exit(1)
}

let password = ''
process.stdin.setEncoding('utf8')
for await (const chunk of process.stdin) password += chunk
password = password.replace(/[\r\n]+$/, '')

const c = settings(process.env)
const db = await database(c)
try {
  await createAccount(db, login, password, role)
  console.log(`Provisioned ${role} operator '${login}'`)
} finally {
  await db.close()
}
