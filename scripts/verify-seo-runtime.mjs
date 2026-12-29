import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {ROUTES,ORIGIN} from '../src/seo/routes.mjs';
// No browser/network needed: exercises the real compiled runtime with a minimal DOM contract.
class El {
  constructor(tag){this.tagName=tag;this.attrs={};this.textContent='';this.isConnected=false;}
  setAttribute(k,v){this.attrs[k]=String(v);}
  getAttribute(k){return this.attrs[k]??null;}
  set content(v){this.setAttribute('content',v);} get content(){return this.getAttribute('content');}
  set rel(v){this.setAttribute('rel',v);}
  set href(v){this.setAttribute('href',v);}
  remove(){this.isConnected=false;}
}
const els=[];
const matches=(selector,e)=>{
  const m=selector.match(/^(\w+)\[([^=\]]+)(?:="([^"]*)")?\]$/);
  assert(m,selector);return e.isConnected && e.tagName===m[1] && e.getAttribute(m[2])!==null && (m[3]===undefined||e.getAttribute(m[2])===m[3]);
};
const head={
  append(el){el.isConnected=true;if(!els.includes(el))els.push(el);},
  querySelectorAll(s){return els.filter(e=>matches(s,e));},
  querySelector(s){return this.querySelectorAll(s)[0]??null;},
};
globalThis.document={head,title:'',createElement:(tag)=>new El(tag),querySelector:s=>head.querySelector(s)};
globalThis.window={location:{hostname:'kaiprakriti.com',protocol:'https:'}};
const buildMarker=new El('meta');buildMarker.setAttribute('name','kp-seo-build');buildMarker.content='production';head.append(buildMarker);
const duplicates=[new El('meta'),new El('meta')];
for(const el of duplicates){el.setAttribute('name','description');el.content='old';head.append(el);}
const compiled=await build({entryPoints:['src/seo/runtime.ts'],bundle:true,write:false,format:'esm',platform:'browser'});
const {applyRouteSeo}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].contents).toString('base64'));
for(const [path,p] of Object.entries(ROUTES)){
  applyRouteSeo(path);
  assert.equal(document.title,p.title);
  assert.equal(head.querySelectorAll('meta[name="description"]').length,1);
  assert.equal(head.querySelector('meta[name="description"]').content,p.description);
  assert.equal(head.querySelector('link[rel="canonical"]').getAttribute('href'),ORIGIN+path);
  assert.equal(head.querySelector('meta[property="og:url"]').content,ORIGIN+path);
  assert.equal(head.querySelector('meta[property="og:image"]').content,ORIGIN+p.image);
  assert.equal(head.querySelector('meta[name="robots"]').content,'index, follow, max-image-preview:large');
  const graph=JSON.parse(head.querySelector('script[data-kp-seo]').textContent)['@graph'];
  assert(graph.some(x=>x.url===ORIGIN+path));
}
for(const path of ['/admin','/admin-login','/not-found']){
  applyRouteSeo(path);
  assert.equal(head.querySelector('meta[name="robots"]').content,'noindex, nofollow');
  assert.equal(head.querySelector('meta[name="description"]'),null);
  assert.equal(head.querySelector('link[rel="canonical"]'),null);
  assert.equal(head.querySelector('script[data-kp-seo]'),null);
  assert.equal(head.querySelector('meta[property="og:title"]'),null);
}
applyRouteSeo('/advisory/cbam');assert.equal(head.querySelector('meta[name="robots"]').content,'index, follow, max-image-preview:large');
window.location.hostname='deploy-preview-999--example.netlify.app';
applyRouteSeo('/academy/cbam');assert.equal(head.querySelector('meta[name="robots"]').content,'noindex, nofollow');
window.location.hostname='kaiprakriti.com';buildMarker.content='preview';
applyRouteSeo('/academy/cbam');assert.equal(head.querySelector('meta[name="robots"]').content,'noindex, nofollow');
console.log('PASS: real compiled SPA head update for 20 routes; duplicate handling, private-route removal, public recovery, canonical social links, preview noindex both host and build guards.');
