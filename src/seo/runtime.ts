import { ROUTES, ORIGIN, routeTitle, structuredData } from './routes.mjs';

/** Keep head fields correct after React in-app navigation, not only first load.
 * No tracking or external requests; all URLs are allowlisted business routes.
 */
export function applyRouteSeo(pathname: string) {
  if (typeof document === 'undefined') return;
  const route = ROUTES[pathname as keyof typeof ROUTES];
  document.title = routeTitle(pathname);
  const permittedHost = /^(www\.)?kaiprakriti\.com$/.test(window.location.hostname) && window.location.protocol === 'https:';
  const production = document.querySelector('meta[name="kp-seo-build"]')?.getAttribute('content') === 'production' && permittedHost;
  const upsertMeta = (attribute: 'name' | 'property', name: string, value?: string) => {
    const all = Array.from(document.head.querySelectorAll<HTMLMetaElement>(`meta[${attribute}="${name}"]`));
    if (!value) { all.forEach((el) => el.remove()); return; }
    const el = all.shift() || document.createElement('meta');
    all.forEach((e) => e.remove());
    el.setAttribute(attribute, name);
    el.content = value;
    if (!el.isConnected) document.head.append(el);
  };
  upsertMeta('name', 'robots', route && production ? 'index, follow, max-image-preview:large' : 'noindex, nofollow');
  upsertMeta('name', 'description', route?.description);
  const canonical=document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if(route) {
    const link = canonical || document.createElement('link');
    link.rel='canonical'; link.href=ORIGIN+pathname;
    if(!canonical) document.head.append(link);
  } else canonical?.remove();
  const social = route ? {
    'og:title': route.title, 'og:description': route.description, 'og:type': 'website',
    'og:url': ORIGIN+pathname, 'og:image': ORIGIN+route.image, 'og:image:alt': 'Kai Prakriti — ESG advisory and learning',
    'og:site_name': 'Kai Prakriti', 'og:locale': 'en_IN',
  } : {};
  for (const k of ['og:title','og:description','og:type','og:url','og:image','og:image:alt','og:site_name','og:locale']) upsertMeta('property',k,social[k as keyof typeof social]);
  const twitter = route ? {'twitter:card':'summary_large_image','twitter:title':route.title,'twitter:description':route.description,'twitter:image':ORIGIN+route.image} : {};
  for (const k of ['twitter:card','twitter:title','twitter:description','twitter:image']) upsertMeta('name', k, twitter[k as keyof typeof twitter]);
  const prior=document.head.querySelector('script[data-kp-seo]');
  if(route) {
    const ld=prior || document.createElement('script');
    ld.setAttribute('type','application/ld+json'); ld.setAttribute('data-kp-seo','');
    ld.textContent=JSON.stringify(structuredData(pathname)).replace(/</g,'\\u003c');
    if(!prior) document.head.append(ld);
  } else prior?.remove();
}
