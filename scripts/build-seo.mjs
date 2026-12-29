import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync, unlinkSync, readdirSync } from 'node:fs';
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import { resolve, basename } from 'node:path';
import { ORIGIN, ROUTES, PRIVATE_TITLES, PUBLIC_NAV, SOCIAL_SOURCE, structuredData, labels, PRIVACY_NOTICE_APPROVED } from '../src/seo/routes.mjs';

const dist=resolve('dist');
const source=resolve('src/assets/images');
// Historical AI Studio HTML snapshots are not current public routes. Keep originals in source,
// but do not publish duplicate/stale pages or their retired contact links.
const archive=resolve(dist,'assets/aistudio');
if(existsSync(archive))for(const item of readdirSync(archive,{withFileTypes:true}))
  if(item.isFile()&&item.name.endsWith('.html'))unlinkSync(resolve(archive,item.name));
const orig=readFileSync(resolve(dist,'index.html'),'utf8');
const production = process.env.CONTEXT === 'production';
if(production&&!PRIVACY_NOTICE_APPROVED) throw Error('Release blocked: obtain owner/legal approval of privacy notice and complete the approved content first. Review build remains available.');
const buildMode=production?'production':'preview';
const enc=(s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const tag=(a,n,v) => `<meta ${a}="${enc(n)}" content="${enc(v)}" />`;
const neutral=orig.replace(/<title>[\s\S]*?<\/title>\s*/i,'').replace(/<meta\s+[^>]*(?:name="description"|name="robots"|property="og:[^"]+"|name="twitter:[^"]+")[^>]*>\s*/gi,'');
if(!neutral.includes('</head>')||!neutral.includes('<div id="root"></div>')) throw Error('Vite shell structure changed; inspect before deploying.');
mkdirSync(resolve(dist,'_kp-seo'),{recursive:true}); mkdirSync(resolve(dist,'social'),{recursive:true});
for(const [key,file] of Object.entries(SOCIAL_SOURCE)) copyFileSync(resolve(source,file),resolve(dist,'social',key+'.jpg'));
const uri = (p)=>p==='/'?'index.html':'_kp-seo/'+p.slice(1).replaceAll('/','-')+'.html';
// Use exactly the same React public route module and content as the browser.
// Render on build, not at request time; interactive/consent/lead forms are unavailable
// without JavaScript and never submit a raw HTML form.
const temp=resolve('scripts/.kp-prerender.generated.mjs');
await build({entryPoints:['scripts/prerender-public.tsx'],outfile:temp,bundle:true,format:'esm',platform:'node',packages:'external',jsx:'automatic',logLevel:'silent'});
const {renderPublic}=await import(pathToFileURL(temp).href);
function fallback(path,p) {
  let markup=renderPublic(path);
  // React output is generated only from our own known public route components.
  // Do not leave any non-JS form controls with an accidental GET action.
  markup=markup.replace(/<form\b[^>]*>[\s\S]*?<\/form>/gi,'<section class="paper kp-static-form"><h2>Contact Kai Prakriti</h2><p>Online enquiry and course interest forms need JavaScript. To contact us without JavaScript, email <a href="mailto:operations@kaiprakriti.com">operations@kaiprakriti.com</a>.</p></section>');
  markup=markup.replace(/<button\b(?![^>]*\bdisabled(?:[=\s>]))/gi,'<button disabled aria-disabled="true"');
  markup=markup.replace(/<link[^>]+rel="preload"[^>]*>/gi,'');
  if(!/<h1[\s>]/i.test(markup))throw Error('Missing rendered H1 '+path);
  const nav=PUBLIC_NAV.map(h=>`<a href="${enc(h)}">${enc(labels(h))}</a>`).join(' · ');
  const noscript=`<noscript><nav aria-label="Public site navigation" style="padding:14px;background:#102e30;color:#f7f6ed;font:16px system-ui;line-height:2">${nav}</nav><p style="padding:14px">Interactive forms and filters require JavaScript. The page content and links remain available.</p><style>.kp-v14 [data-reveal],.kp-v14 .hero-enter,.kp-v14 .challenge-card{opacity:1!important;transform:none!important;animation:none!important}.kp-v14 .capa-challenge-grid{display:grid!important;grid-template-columns:1fr!important;overflow:visible!important}.kp-v14 .kp-mobile-toggle,.kp-v14 .challenge-controls{display:none!important}</style></noscript>`;
  return '<div id="root" data-kp-prerender="public">'+noscript+markup+'</div>';
}
function publicHead(path,p) {
  const url=ORIGIN+path;
  return [
    `<title>${enc(p.title)}</title>`,
    tag('name','description',p.description),tag('name','robots',production?'index, follow, max-image-preview:large':'noindex, nofollow'),
    tag('name','kp-seo-build',buildMode),
    `<link rel="canonical" href="${url}" />`,
    ...Object.entries({'og:title':p.title,'og:description':p.description,'og:type':'website','og:url':url,'og:image':ORIGIN+p.image,'og:image:alt':'Kai Prakriti — ESG advisory and learning','og:site_name':'Kai Prakriti','og:locale':'en_IN'}).map(([n,v])=>tag('property',n,v)),
    ...Object.entries({'twitter:card':'summary_large_image','twitter:title':p.title,'twitter:description':p.description,'twitter:image':ORIGIN+p.image}).map(([n,v])=>tag('name',n,v)),
    `<script type="application/ld+json" data-kp-seo>${JSON.stringify(structuredData(path)).replace(/</g,'\\u003c')}</script>`,
    ...(path==='/'?[`<link rel="preload" as="image" href="/media/hills-828.webp" imagesrcset="/media/hills-320.webp 320w, /media/hills-640.webp 640w, /media/hills-828.webp 828w, /media/hills-1280.webp 1280w" imagesizes="100vw" fetchpriority="high" />`]:[]),
  ].join('\n    ');
}
for(const [path,p] of Object.entries(ROUTES)){
  if(p.description.length>165) throw Error(`Description too long: ${path}`);
  for(const related of p.related) if(!ROUTES[related]) throw Error(`Invalid related path: ${related}`);
  const html=neutral.replace('</head>',publicHead(path,p)+'\n  </head>').replace('<div id="root"></div>',()=>fallback(path,p));
  writeFileSync(resolve(dist,uri(path)),html);
}
unlinkSync(temp);
for(const [path,title] of Object.entries(PRIVATE_TITLES)) {
  const html=neutral.replace('</head>',`<title>${enc(title)}</title>\n    ${tag('name','robots','noindex, nofollow')}\n    ${tag('name','kp-seo-build',buildMode)}\n  </head>`);
  writeFileSync(resolve(dist,uri(path)),html);
}
writeFileSync(resolve(dist,'404.html'),`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Page not found | Kai Prakriti</title></head><body style="margin:0;padding:6vw;color:#102e30;background:#f7f6ed;font:18px/1.5 system-ui"><main><h1>Page not found</h1><p>We couldn't find that page. Explore <a href="/">Home</a>, <a href="/advisory">Advisory</a>, <a href="/academy">Academy</a> or <a href="/contact">Contact</a>.</p></main></body></html>`);
writeFileSync(resolve(dist,'robots.txt'), production
  ? `User-agent: *\nDisallow: /api/\nDisallow: /health\nDisallow: /ready\nDisallow: /_kp-seo/\n# Admin shells send noindex, nofollow and require authentication.\nSitemap: ${ORIGIN}/sitemap.xml\n`
  : 'User-agent: *\nDisallow: /\n');
const sitemap=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(ROUTES).map(p=>`  <url><loc>${ORIGIN+p}</loc></url>`).join('\n')}\n</urlset>\n`;
writeFileSync(resolve(dist,'sitemap.xml'),sitemap);
// Exact rewrites: known public routes only. Keep APIs, admin and unknown-route 404 handling separate.
// Existing Netlify /api/v1/*, /health and /ready use Functions config.path; no catch-all.
const aliases = Object.keys(ROUTES).filter(p=>p!=='/').map(p=>[`/${p.slice(1).replaceAll('/','-')}.html`,p]);
const rules=['# Generated by scripts/build-seo.mjs; do not edit dist/_redirects.',
  ...aliases.map(([from,to])=>`${from} ${to} 301!`),
  ...Object.keys(ROUTES).filter(p=>p!=='/').map(p=>`${p} /${uri(p)} 200`),
  ...Object.keys(PRIVATE_TITLES).map(p=>`${p} /${uri(p)} 200`)];
writeFileSync(resolve(dist,'_redirects'),rules.join('\n')+'\n');
// Old AI Studio public HTML snapshots remain available but are not canonical pages.
const legacyDir=resolve(dist,'assets/aistudio');
const archived=existsSync(legacyDir)?readdirSync(legacyDir).filter(name=>name.endsWith('.html')):[];
writeFileSync(resolve(dist,'_headers'),archived.map(name=>'/assets/aistudio/'+name+'\n  X-Robots-Tag: noindex, nofollow').join('\n')+'\n');

console.log(`SEO ${buildMode}: ${Object.keys(ROUTES).length} unique public pages, ${Object.keys(PRIVATE_TITLES).length} noindex admin shells, sitemap, robots, 404, ${Object.keys(SOCIAL_SOURCE).length} social images.`);
