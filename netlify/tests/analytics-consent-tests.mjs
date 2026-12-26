import assert from 'node:assert/strict'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')
const bundled=await build({stdin:{contents:"export * from './src/services/analyticsConsent.ts'; export * from './src/services/ga4Pageview.ts'; export * from './src/services/leadConversion.ts';",resolveDir:root,loader:'ts'},bundle:true,write:false,format:'esm',platform:'browser',define:{'import.meta.env.PROD':'true'}})
const m=await import('data:text/javascript;base64,'+Buffer.from(bundled.outputFiles[0].contents).toString('base64'))
const events=[],scripts=[],cookies=[],storage=new Map()
const fakeDoc={referrer:'https://www.linkedin.com/path?secret=hidden',head:{appendChild(x){scripts.push(x)}},createElement(name){return {name}},set cookie(value){cookies.push(value)}}
const fakeWindow={location:{origin:'https://kaiprakriti.com',hostname:'kaiprakriti.com',pathname:'/contact'},localStorage:{getItem(k){return storage.get(k)??null},setItem(k,v){storage.set(k,v)}},dispatchEvent(){}}
globalThis.window=fakeWindow;globalThis.document=fakeDoc
assert.equal(m.getAnalyticsConsent(),'unset')
assert.equal(m.decodeAnalyticsConsent('{"version":1,"choice":"granted","expiresAt":1}'),'unset')
m.trackPublicPage('/contact','Contact')
assert.equal(scripts.length,0,'no GA tag before consent')
assert.equal(fakeWindow.gtag,undefined)
assert(cookies.every(c=>/^(_ga|_ga_KKZN6CKBR3)=;/.test(c)),'only known analytics cookies expire')
assert(!m.reportLeadConversion({saved:true,deduplicated:false},{category:'general',topic:'general',source:'/contact'},true))
m.setAnalyticsConsent('denied');m.trackPublicPage('/contact','Contact')
assert.equal(scripts.length,0,'decline never loads GA')
assert.equal(m.getAnalyticsConsent(),'denied')
m.setAnalyticsConsent('granted');m.trackPublicPage('/contact','Contact')
assert.equal(scripts.length,1)
assert.equal(m.getAnalyticsConsent(),'granted')
const commands=fakeWindow.dataLayer.map(a=>Array.from(a))
assert.deepEqual(commands[0],['consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'}])
assert.equal(commands[1][2].analytics_storage,'granted')
assert.equal(commands[1][2].ad_storage,'denied')
assert(commands.some(a=>a[0]==='config'&&a[2].cookie_expires===15552000&&a[2].cookie_update===false))
assert(commands.some(a=>a[0]==='event'&&a[1]==='page_view'&&a[2].page_location==='https://kaiprakriti.com/contact'&&a[2].page_referrer==='https://www.linkedin.com'))
assert(!JSON.stringify(commands).includes('secret'))
const before=commands.length;m.trackPublicPage('/contact','Contact');assert.equal(fakeWindow.dataLayer.length,before,'duplicate page effect is ignored')
assert(m.reportLeadConversion({saved:true,deduplicated:false},{category:'general',topic:'general',source:'/contact'},true))
m.trackPublicPage('/admin','Admin');assert.equal(fakeWindow['ga-disable-G-KKZN6CKBR3'],true)
assert.equal(m.publicPageFields('http://127.0.0.1:4194','/contact','Contact','',true,true),null)
assert.equal(m.publicPageFields('https://preview--kaiprakriti.netlify.app','/contact','Contact','',true,true),null)
assert.equal(m.publicPageFields('https://kaiprakriti.com','/contact?email=example','Contact','',true,true),null)
m.setAnalyticsConsent('denied');m.trackPublicPage('/contact','Contact')
assert.equal(fakeWindow['ga-disable-G-KKZN6CKBR3'],true)
assert(fakeWindow.dataLayer.map(a=>Array.from(a)).some(a=>a[0]==='consent'&&a[1]==='update'&&a[2].analytics_storage==='denied'))
assert(!m.reportLeadConversion({saved:true,deduplicated:false},{category:'general',topic:'general',source:'/contact'},true),'withdrawal blocks conversions')
assert(cookies.every(c=>/^(_ga|_ga_KKZN6CKBR3)=;/.test(c)))
delete globalThis.window;delete globalThis.document
console.log('Analytics cookie consent tests passed: default/decline/grant, ads denied, revocation, production/PII guards, no network.')
