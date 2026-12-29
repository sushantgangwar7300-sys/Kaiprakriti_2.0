/** Local-only browser regression, using a static harness that mirrors generated
 * exact Netlify rules. Do not run against production. No network leaves localhost.
 * Requires Chromium and playwright-core; optional PLAYWRIGHT_CORE_PATH override.
 */
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { resolve, extname } from 'node:path';
import { ORIGIN, ROUTES } from '../src/seo/routes.mjs';
const require=createRequire(import.meta.url);
// Browser module loaded only for visual tests; HTTP mode needs no extra package.
const dist=resolve('dist');
const rules=readFileSync(resolve(dist,'_redirects'),'utf8').split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>l.split(/\s+/));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.xml':'application/xml','.txt':'text/plain','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp'};
const apiCalls=[];
const server=createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost'), path=u.pathname.replace(/\/+$/,'')||'/';
  if(path.startsWith('/api/') || ['/health','/ready'].includes(path)) {
    apiCalls.push({path,method:req.method});
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    if(path==='/api/v1/session' && req.method==='GET') {
      res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({csrf:'synthetic-local-token',role:'anonymous'}));
    }
    if(path==='/health'){res.writeHead(200,{'Content-Type':'application/json'});return res.end('{"ok":true,"context":"local-test","mailActive":false}');}
    if(path==='/ready'){res.writeHead(200,{'Content-Type':'application/json'});return res.end('{"ok":true,"db":"mock"}');}
    res.writeHead(404,{'Content-Type':'application/json'});return res.end('{"error":"mock route not found"}');
  }
  const rule=rules.find(r=>r[0]===path);
  if(rule?.[2]==='301!'){res.writeHead(301,{Location:rule[1]});return res.end();}
  const target=rule?.[1] || (path==='/'?'/index.html':path);
  const file=resolve(dist,target.slice(1));
  if(path.startsWith('/admin')) res.setHeader('X-Robots-Tag','noindex, nofollow');
  if(file.startsWith(dist+'/')&&existsSync(file)&&statSync(file).isFile()){
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream'});return res.end(readFileSync(file));
  }
  res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});res.end(readFileSync(resolve(dist,'404.html')));
});
await new Promise(r=>server.listen(Number(process.env.SEO_PORT)||0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
if(process.env.SEO_SERVE_ONLY==='1'){console.log('Local static preview: '+origin);await new Promise(r=>process.once('SIGTERM',r));await new Promise(r=>server.close(r));process.exit(0);}
if(process.env.SEO_HTTP_ONLY==='1') {
  try {
    for(const path of Object.keys(ROUTES)) {
      const r=await fetch(origin+path,{redirect:'manual'});assert.equal(r.status,200,path);
      const html=await r.text();assert(html.includes('href="'+ORIGIN+path+'"'),path);
      const utm=await fetch(origin+path+'?utm_source=linkedin');assert.equal(utm.status,200,path);
    }
    for(const path of ['/robots.txt','/sitemap.xml','/social/cbam.jpg']) assert.equal((await fetch(origin+path)).status,200,path);
    for(const path of ['/admin','/admin-login']) {
      const r=await fetch(origin+path);assert.equal(r.status,200,path);
      assert.equal(r.headers.get('X-Robots-Tag'),'noindex, nofollow');
      assert((await r.text()).includes('name="robots" content="noindex, nofollow"'));
    }
    assert.equal((await fetch(origin+'/advisory/unknown-test')).status,404);
    assert.equal((await fetch(origin+'/unknown-test')).status,404);
    const alias=await fetch(origin+'/advisory-cbam.html',{redirect:'manual'});
    assert.equal(alias.status,301);assert.equal(alias.headers.get('location'),'/advisory/cbam');
    for(const p of ['/health','/ready']) assert.equal((await fetch(origin+p)).headers.get('content-type'),'application/json');
    const unknown=await fetch(origin+'/api/v1/unknown');assert.equal(unknown.status,404);assert.equal(unknown.headers.get('content-type'),'application/json');
    console.log('PASS: isolated local HTTP harness — 20 canonical and 20 UTM URLs, robots/sitemap/image, 2 admin shells/noindex, 301 alias, unknown 404, health/ready mock and API 404 unaffected by page rewrites.');
  } finally {await new Promise(r=>server.close(r));}
  process.exit(0);
}
const {chromium}=require(process.env.PLAYWRIGHT_CORE_PATH || 'playwright-core');
const executablePath=process.env.CHROMIUM_EXECUTABLE;
const browser=await chromium.launch({...(executablePath?{executablePath}:{}),headless:true,args:['--no-sandbox']});
try {
  const errors=[],checks=[];
  for(const width of [320,375,390,768,1440]){
    const ctx=await browser.newContext({viewport:{width,height:({320:568,375:667,390:844,768:1024,1440:900})[width]},reducedMotion:'reduce'});
    await ctx.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
    const p=await ctx.newPage();
    const seen=[];
    p.on('request',r=>seen.push(r.url()));
    p.on('pageerror',e=>errors.push(String(e)));
    for(const [path,meta] of Object.entries(ROUTES)){
      const response=await p.goto(origin+path,{waitUntil:'domcontentloaded'});
      assert.equal(response.status(),200,path);
      await p.locator('.kp-v14').first().waitFor({state:'visible'});
      await p.waitForFunction(()=>document.getElementById('root')?.dataset.kpMounted==='true');
      await p.waitForFunction(()=>document.querySelector('meta[name="robots"]')?.content==='noindex, nofollow'); // local host is always noindex
      assert.equal(await p.title(),meta.title,path);
      assert.equal(await p.locator('h1').count(),1,path+' H1 count');
      const mobileWA=p.locator('nav .kp-nav-whatsapp'), desktopWA=p.locator('.kp-wa-fab');
      assert.equal(await mobileWA.getAttribute('href'),'https://wa.me/918077256498');
      assert.equal(await desktopWA.getAttribute('href'),'https://wa.me/918077256498');
      if(width<=900){
        assert(await mobileWA.isVisible(),path+' mobile direct WhatsApp must remain visible');
        assert(!(await desktopWA.isVisible()),path+' floating WhatsApp must not overlap mobile content');
        const b=await mobileWA.boundingBox();assert(b.width>=44&&b.height>=44,path+' mobile WhatsApp tap target');
        const fixed=await mobileWA.evaluate(e=>getComputedStyle(e).position==='fixed');assert(!fixed,path+' mobile WhatsApp should be in-flow');
      }else{assert(!(await mobileWA.isVisible()));assert(await desktopWA.isVisible());}
      assert.equal(await p.locator('meta[name="description"]').getAttribute('content'),meta.description,path);
      assert.equal(await p.locator('link[rel="canonical"]').getAttribute('href'),ORIGIN+path,path);
      if(path==='/'){
        const cards=p.locator('.capa-challenge-grid article');assert.equal(await cards.count(),4);
        const layout=await p.locator('.capa-challenge-grid').evaluate(e=>({width:e.clientWidth,cards:[...e.querySelectorAll('article')].map(a=>a.getBoundingClientRect().width)}));assert(layout.cards.every(w=>w<=layout.width+2));
        const banner=p.getByRole('complementary',{name:'Optional privacy preferences'});
        if(await banner.count()){assert(await p.getByRole('button',{name:'Reject optional'}).isVisible());await p.getByRole('button',{name:'Reject optional'}).click();}
      }
      const dims=await p.evaluate(()=>({viewport:innerWidth,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth}));
      assert(dims.doc<=width+1 && dims.body<=width+1,JSON.stringify({path,width,dims}));
      if(['/','/academy','/academy/cbam','/contact'].includes(path)){
        assert(await p.locator('form').count()>=1,path+' enquiry form must remain interactive');
        if(path!=='/contact'){const f=p.getByRole('form',{name:'Course launch interest'});assert.equal(await f.locator('input[type=email][required]').count(),1);assert.equal(await f.locator('input[name=learner],input[name=phone],input[name=role]').count(),0);
          const contrast = await f.locator('.kp-form-privacy a').evaluate(link=>{
            const color = rgb => rgb.match(/[\d.]+/g).slice(0,3).map(Number);
            const lum = v => color(v).map(c=>c/255).map(c=>c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4).reduce((n,c,i)=>n+c*[0.2126,0.7152,0.0722][i],0);
            const fg=lum(getComputedStyle(link).color),bg=lum(getComputedStyle(link.closest('form')).backgroundColor);
            return (Math.max(fg,bg)+0.05)/(Math.min(fg,bg)+0.05);
          });
          assert(contrast>=4.5, `${path} at ${width}px: privacy link contrast ${contrast.toFixed(2)}:1`);}
        const unlabeled=await p.locator('form input:not([type="hidden"]),form select,form textarea').evaluateAll(els=>els.filter(e=>!e.labels?.length && !e.getAttribute('aria-label') && e.getAttribute('tabindex')!=='-1' && !e.closest('[aria-hidden="true"]')).map(e=>e.name||e.outerHTML.slice(0,120)));
        assert.equal(unlabeled.length,0,path+' visible input lacks label: '+unlabeled.join(';'));
      }
      assert(!seen.some(x=>/AdminDashboardPage-.*\.js/.test(x)),path+' loaded admin dashboard chunk');
      checks.push({path,width,status:response.status(),h1:await p.locator('h1').innerText(),overflow:dims.doc-width});
      if(process.env.SEO_SCREENSHOT_DIR && ((width===390&&path==='/academy/cbam')||(width===1440&&path==='/advisory/cbam'))) {
        mkdirSync(process.env.SEO_SCREENSHOT_DIR,{recursive:true});
        await p.screenshot({path:resolve(process.env.SEO_SCREENSHOT_DIR,width+(width===390?'-mobile-academy-cbam.png':'-desktop-advisory-cbam.png')),fullPage:false});
      }
    }
    // SPA click changes metadata; query terms stay out of canonical and social URLs.
    await p.goto(origin+'/advisory',{waitUntil:'domcontentloaded'});
    await p.locator('.kp-v14').first().waitFor({state:'visible'});
      await p.waitForFunction(()=>document.getElementById('root')?.dataset.kpMounted==='true');
    if(width<=900) await p.getByRole('button',{name:'Open navigation menu'}).click();
    const relevant=p.getByRole('link',{name:'Academy',exact:true});
    await relevant.filter({visible:true}).first().click();
    await p.waitForURL(origin+'/academy');
    await p.waitForFunction(t=>document.title===t,ROUTES['/academy'].title);
    assert.equal(await p.locator('link[rel="canonical"]').getAttribute('href'),ORIGIN+'/academy');
    await p.goBack();await p.waitForFunction(t=>document.title===t,ROUTES['/advisory'].title);
    await p.goto(origin+'/contact?type=academy&utm_source=linkedin',{waitUntil:'domcontentloaded'});
    await p.locator('.kp-v14').first().waitFor({state:'visible'});
      await p.waitForFunction(()=>document.getElementById('root')?.dataset.kpMounted==='true');
    assert.equal(await p.locator('link[rel="canonical"]').getAttribute('href'),ORIGIN+'/contact');
    assert(!seen.some(x=>/google-analytics|googletagmanager/.test(x)),'local preview must never request live GA');
    await ctx.close();
  }
  assert.equal(checks.length,100);
  const c=await browser.newContext({viewport:{width:1280,height:800}});
  await c.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
  const p=await c.newPage();
  const missing=await p.goto(origin+'/advisory/nonexistent-seo-test');
  assert.equal(missing.status(),404);
  const old=await p.goto(origin+'/advisory-cbam.html');assert.equal(old.status(),200);assert.equal(new URL(p.url()).pathname,'/advisory/cbam');
  const api404=await fetch(origin+'/api/v1/unknown');assert.equal(api404.status,404);assert.equal(api404.headers.get('content-type'),'application/json');
  const r=await p.goto(origin+'/admin');assert.equal(r.status(),200);
  await p.getByLabel('Operator Handle').waitFor({state:'visible'});
  assert.equal(await p.locator('meta[name=robots]').getAttribute('content'),'noindex, nofollow');
  assert.equal(await p.locator('link[rel=canonical]').count(),0);
  assert.equal(await p.locator('text=Sign in securely to open your dashboard.').count(),1);
  assert(!apiCalls.some(x=>x.method==='POST'),'no real or mock form submissions allowed');
  await p.goto(origin+'/admin-login');await p.getByLabel('Operator Handle').waitFor({state:'visible'});
  assert.equal(await p.locator('meta[name=robots]').getAttribute('content'),'noindex, nofollow');
  await c.close();
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({pass:true,rendered:checks.length,widths:[320,375,390,768,1440],zeroOverflow:checks.every(x=>x.overflow<=1),spaNavigation:true,queryCanonical:true,legacy301:true,unknown404:true,api404:true,adminAnonymousGate:true,adminNoindex:true,noLiveTracking:true,noFormPost:true,pageErrors:0},null,2));
} finally {await browser.close();await new Promise(r=>server.close(r));}
