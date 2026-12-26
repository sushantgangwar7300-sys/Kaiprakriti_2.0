import assert from 'node:assert/strict'
import { deferOutboxWork, enqueueLeadOutbox, RECIPIENT_SLOTS } from '../lib/jobs.mjs'

let registered, release, finished = false, failures = 0
let gate = new Promise(resolve => { release = resolve })
const context = { waitUntil(promise) { registered = promise } }
await deferOutboxWork(context, async () => { await gate; finished = true }, () => failures++)
assert(registered instanceof Promise)
assert.equal(finished, false, 'HTTP work can return without waiting for mail delivery')
release()
await registered
assert.equal(finished, true)
assert.equal(failures, 0)

let fallbackFinished = false
await deferOutboxWork({}, async () => { fallbackFinished = true })
assert(fallbackFinished, 'Local fallback still awaits mail')
let fallbackCount = 0
await deferOutboxWork({waitUntil(){throw Error('unsupported')}}, async ()=>{fallbackCount++})
assert.equal(fallbackCount,1,'Throwing runtime fallback runs work once')

await deferOutboxWork({}, async()=>{throw Error('synthetic')},()=>{failures++})
assert.equal(failures,1,'Errors remain caught for deferred retry')
const calls = []
await enqueueLeadOutbox(async(sql,args)=>{calls.push({sql,args});return []},'synthetic-test-id',1234)
assert.equal(calls.length,1,'Three jobs inserted using one database roundtrip')
const {sql,args}=calls[0]
assert(sql.includes('on conflict(idempotency_key) do nothing'))
assert.equal(args[3],'synthetic-test-id')
assert.equal(args[4],RECIPIENT_SLOTS[0])
assert.equal(args[5],'mail:synthetic-test-id:recipient_1')
assert.equal(args[6],RECIPIENT_SLOTS[1])
assert.equal(args[7],'mail:synthetic-test-id:recipient_2')
assert.equal(args[8],'lead-created:synthetic-test-id')
assert.equal(args[9],1234)
console.log('Outbox latency tests passed (mock waitUntil, fallback, error-safe, batch idempotency).')
