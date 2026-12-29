import assert from 'node:assert/strict';
import {readFileSync,existsSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {ORIGIN,ROUTES,PRIVATE_TITLES,structuredData} from '../src/seo/routes.mjs';
const root=resolve('dist'), read=(p)=>readFileSync(resolve(root,p),'utf8');
const manifest=read('_redirects'), sitemap=read('sitemap.xml'), robots=read('robots.txt');
const production=read('index.html').includes('name="kp-seo-build" content="production"');
const norm=(p)=>p==='/'?'index.html':'_kp-seo/'+p.slice(1).replaceAll('/','-')+'.html';
const ids=new Set(Object.keys(ROUTES)), titles=new Set(), descs=new Set();
assert.equal(ids.size,20);
for (const [p,m] of Object.entries(ROUTES)) {
  const h=read(norm(p));
  assert.equal((h.match(/<title>/g)||[]).length,1,p);
  assert.equal((h.match(/name="description"/g)||[]).length,1,p);
  assert.equal((h.match(/rel="canonical"/g)||[]).length,1,p);
  assert(h.includes('rel="canonical" href="'+ORIGIN+p+'"'),p);
  assert(h.includes('property="og:url" content="'+ORIGIN+p+'"'),p);
  assert(h.includes('property="og:image" content="'+ORIGIN+m.image+'"'),p);
  assert(h.includes('name="twitter:image"'),p);
  assert(h.includes('name="robots" content="'+(production?'index, follow, max-image-preview:large':'noindex, nofollow')+'"'),p);
  assert(existsSync(resolve(root,m.image.slice(1))),p);
  assert(/<h1[\s>]/.test(h),p);
  assert(h.includes('data-kp-prerender="public"'),p);
  assert(h.includes('<h2')&&h.length>5000,p+' substantive rendered content');
  assert(!h.includes('<form'),p+' static fallback must never collect data');
  for(const b of h.matchAll(/<button[^>]*>/gi)) assert(/disabled/.test(b[0]),p+' inert button');
  const ld=JSON.parse(h.match(/<script type="application\/ld\+json" data-kp-seo>(.*?)<\/script>/s)[1]);
  assert.deepEqual(ld,structuredData(p),p);
  assert(sitemap.includes('<loc>'+ORIGIN+p+'</loc>'),p);
  if(p!=='/') assert(manifest.includes(p+' /'+norm(p)+' 200'),p);
  assert(!titles.has(m.title),p);titles.add(m.title);
  assert(!descs.has(m.description),p);descs.add(m.description);
  assert(m.title.length<=65 && m.description.length<=165,p);
  for (const related of m.related) assert(ids.has(related),related+' not public');
}
assert.equal((sitemap.match(/<loc>/g)||[]).length,20);
for(const m of sitemap.matchAll(/<loc>(.*?)<\/loc>/g)) assert(!/\/admin|\/api\/|\?|#/.test(m[1]));
assert(!manifest.includes('/* ') && !manifest.includes('/advisory/* ') && !manifest.includes('/insights/* '));
if(production) assert(robots.includes('Sitemap: '+ORIGIN+'/sitemap.xml')); else assert.equal(robots,'User-agent: *\nDisallow: /\n');
for(const p of Object.keys(PRIVATE_TITLES)){
  const h=read(norm(p));
  assert(h.includes('name="robots" content="noindex, nofollow"'));
  assert(!h.includes('rel="canonical"')&&!h.includes('og:title')&&!h.includes('data-kp-seo'));
  assert(manifest.includes(p+' /'+norm(p)+' 200'));
}
assert(read('404.html').includes('Page not found'));
assert(read('404.html').includes('noindex, nofollow'));
// Read the known backend public-route declaration only; ensure SEO route catalogue matches exactly.
const source=readFileSync('netlify/lib/api.mjs','utf8').match(/export const PUBLIC_SOURCES = \[([\s\S]*?)\]/)[1];
const expected=new Set([...source.matchAll(/'([^']+)'/g)].map(m=>m[1]));
assert.deepEqual(ids,expected);
assert(manifest.includes('/advisory-cbam.html /advisory/cbam 301!'));
assert(read('index.html').includes('rel="preload" as="image"'));
console.log(`PASS: ${production?'production':'preview'} raw metadata, static fallback and schema for 20, unique titles/descriptions, correct OG assets, sitemap, exact redirect mapping, backend route allowlist, admin noindex and 404.`);
