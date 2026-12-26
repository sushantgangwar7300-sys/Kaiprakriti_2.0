import assert from 'node:assert/strict'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')
const bundle=await build({entryPoints:[path.join(root,'src/services/leadConversion.ts')],bundle:true,write:false,format:'esm',platform:'browser',define:{'import.meta.env.PROD':'true'}})
const {emitLeadConversion,reportLeadConversion}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

const events = []
const good = { saved: true, deduplicated: false, ref: 'private-reference' }
const meta = {
  category: 'advisory', topic: 'general', source: '/contact',
  name: 'Synthetic Private', email: 'private@example.invalid', phone: '9999999999',
  journey: { referrerHost: 'private.example.invalid', country: 'IN' },
  request: '00000000-0000-4000-8000-000000000000',
}
const context = {
  productionBuild: true, origin: 'https://kaiprakriti.com', pathname: '/contact',
  consent: true, gtag: (...args) => events.push(args),
}
assert(!emitLeadConversion({ saved: false, deduplicated: false }, meta, context))
assert(!emitLeadConversion({ saved: true, deduplicated: true }, meta, context))
assert(!emitLeadConversion({ saved: true }, meta, context))
assert(!emitLeadConversion(good, meta, { ...context, consent: false }))
assert(!emitLeadConversion(good, meta, { ...context, productionBuild: false }))
assert(!emitLeadConversion(good, meta, { ...context, origin: 'https://deploy-preview-12--kaiprakritinew.netlify.app' }))
assert(!emitLeadConversion(good, meta, { ...context, origin: 'http://kaiprakriti.com' }))
assert(!emitLeadConversion(good, meta, { ...context, origin: 'http://localhost:5173' }))
assert(!emitLeadConversion(good, meta, { ...context, pathname: '/admin' }))
assert(!emitLeadConversion(good, { ...meta, source: '/contact?email=private' }, context))
assert(!emitLeadConversion(good, { ...meta, category: 'private@example.invalid' }, context))
assert(!emitLeadConversion(good, { ...meta, topic: 'private@example.invalid' }, context))
assert(!emitLeadConversion(good, meta, { ...context, gtag: undefined }))
assert(!emitLeadConversion(good, meta, { ...context, gtag: () => { throw new Error('blocked') } }))
assert(!reportLeadConversion(good, meta, true), 'no browser or production build; no real GA calls')
assert.equal(events.length, 0)

assert(emitLeadConversion(good, meta, context))
assert.deepEqual(events[0], ['event', 'generate_lead', {
  send_to: 'G-KKZN6CKBR3', lead_source: 'website_form',
  lead_category: 'advisory', lead_topic: 'general', page_path: '/contact',
  page_location: 'https://kaiprakriti.com/contact', page_referrer: '',
  ignore_referrer: true, page_title: 'Kai Prakriti enquiry',
}])
assert(!JSON.stringify(events).includes('private'))
assert(!JSON.stringify(events).includes('9999999999'))
assert(!JSON.stringify(events).includes('00000000-0000-4000-8000-000000000000'))

assert(emitLeadConversion(good, { category: 'academy', topic: 'cbam', source: '/academy/cbam' },
  { ...context, pathname: '/academy/cbam/', origin: 'https://www.kaiprakriti.com' }))
assert.equal(events[1][2].page_location, 'https://www.kaiprakriti.com/academy/cbam')
assert(!emitLeadConversion(good, { category: 'advisory', topic: 'cbam', source: '/academy/cbam' },
  { ...context, pathname: '/academy/cbam/' }))
assert.equal(events.length, 2)

console.log('GA4 lead conversion: new saved lead and consent only; no duplicate, failure, preview, PII or network passed')