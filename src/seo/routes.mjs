/** Public page metadata. Single source of truth for static HTML, the SPA and sitemap.
 * Do not add admin, API, filtered/search or UTM URLs to this catalogue.
 */
export const ORIGIN = 'https://kaiprakriti.com';
// Owner/legal must approve the privacy notice and update its draft content before release.
export const PRIVACY_NOTICE_APPROVED = false;
const org = 'Kai Prakriti';
const image = (key) => '/social/' + key + '.jpg';
const page = (title, description, heading, intro, topic, kind='WebPage', related=[]) => ({
  title: title + ' | ' + org, description, heading, intro, image: image(topic), kind, related,
});
export const ROUTES = {
  '/': page('ESG & Sustainability Advisory India', 'Practical ESG advisory and professional learning for Indian businesses: EU CBAM readiness, SEBI BRSR, GHG accounting and carbon project documentation.', 'ESG in practice. From the ground up.', 'Learn how to read sustainability data, put it to work in BRSR and CBAM reporting, or get advice on your next disclosure.', 'hills', 'WebPage', ['/advisory','/academy','/advisory/cbam']),
  '/advisory': page('ESG Consulting and Sustainability Advisory', 'Explore practical advisory for CBAM, BRSR Core, corporate greenhouse gas inventories, carbon project documentation and ESG team training in India.', 'From records to reports.', 'Bring a reporting request or a gap in your data. We’ll help trace the figures back to their source.', 'hills', 'CollectionPage', ['/advisory/cbam','/advisory/brsr','/advisory/ghg-accounting','/advisory/carbon-projects','/advisory/esg-training','/advisory/esg','/contact']),
  '/academy': page('ESG Learning Academy and CBAM Training', 'Explore professional ESG learning and a planned self-paced CBAM masterclass. Read free field guides and register interest for course launch updates.', 'ESG learning at your pace.', 'Explore the EU Carbon Border Adjustment Mechanism and learn how to use European Commission guidance when responding to emissions data requests.', 'academy', 'CollectionPage', ['/academy/cbam','/insights/cbam-buyer-request','/contact']),
  '/academy/cbam': page('EU CBAM Course for Indian Professionals', 'A planned self-paced EU CBAM masterclass for exporters, sustainability, finance and compliance teams. Explore the course and register your interest.', 'CBAM for professionals.', 'Explore the EU Carbon Border Adjustment Mechanism and learn how to use European Commission guidance when responding to emissions data requests. Paid online subscription in development. Launch date and price are unconfirmed.', 'academy', 'WebPage', ['/academy','/insights/cbam-buyer-request','/contact']),
  '/advisory/cbam': page('EU CBAM Readiness Advisory for Indian Exporters', 'Prepare EU CBAM data for importers: map product codes and installations, reconcile production records and identify embedded-emissions data gaps.', 'CBAM readiness', 'Map goods and production inputs, identify missing emissions records and prepare a data file for your EU importer.', 'cbam', 'Service', ['/advisory','/insights/cbam-buyer-request','/academy/cbam','/contact']),
  '/advisory/brsr': page('SEBI BRSR and BRSR Core Advisory', 'Organise ESG indicators and traceable evidence for SEBI BRSR and BRSR Core. Prepare documentation for internal reporting and external review.', 'ESG & BRSR Core', 'Reporting leads coordinating finance, HR and operations can organise source evidence for ESG disclosures.', 'brsr', 'Service', ['/advisory','/insights/brsr-evidence','/advisory/esg','/contact']),
  '/advisory/ghg-accounting': page('GHG Accounting: Scope 1, 2 and 3', 'Develop a corporate greenhouse gas inventory with clear reporting boundaries, activity data, emission factors and Scope 1, 2 and 3 working files.', 'Carbon accounting', 'Businesses preparing a first greenhouse gas inventory or revising a prior one can establish boundaries, trace activity data and maintain a working inventory.', 'ghg', 'Service', ['/advisory','/insights/scope-3-purchases-freight','/contact']),
  '/advisory/carbon-projects': page('Carbon Project PDD Documentation Advisory', 'Prepare carbon project descriptions, monitoring records and documentation for review. Independent validation and approval are separate processes.', 'Carbon project documentation.', 'Carbon project documentation support helps prepare project descriptions and evidence for review; preparation alone does not establish project approval.', 'carbon', 'Service', ['/advisory','/faqs','/contact']),
  '/advisory/esg-training': page('ESG Training for Corporate Teams', 'Practical ESG training for consultants and in-house teams responsible for sustainability data, reporting methods, evidence and team handovers.', 'ESG team training', 'Consultants and internal teams responsible for ESG data can build practical skills using records and example reporting tasks.', 'academy', 'Service', ['/advisory','/academy','/contact']),
  '/advisory/esg': page('BRSR Preparation for Smaller Companies', 'Help smaller Indian companies respond to customer ESG and BRSR data requests with clear reporting roles, source records and reusable evidence.', 'BRSR preparation for smaller teams', 'Smaller companies setting up an ESG reporting process for customer requests can prepare coherent records and document the figures they use.', 'brsr', 'Service', ['/advisory','/advisory/brsr','/insights/brsr-evidence','/contact']),
  '/insights': page('ESG, CBAM and Carbon Accounting Field Guides', 'Read practical ESG field guides for CBAM buyer requests, Scope 3 purchases and freight, workforce data and reproducible BRSR evidence.', 'Field notes on ESG.', 'Explore field guides that turn reporting concepts into practical tasks for exporters and sustainability teams.', 'hills', 'CollectionPage', ['/insights/cbam-buyer-request','/insights/scope-3-purchases-freight','/insights/workforce-reporting','/insights/brsr-evidence']),
  '/insights/cbam-buyer-request': page('CBAM Buyer Request: Emissions Data Guide', 'An EU buyer asks for embedded emissions data. Start with product codes, installations, reporting periods and source records for the handover.', 'Your EU buyer wants emissions data. Where do you start?', 'Turn an open-ended request into a list of records your plant can provide.', 'cbam', 'WebPage', ['/insights','/advisory/cbam','/academy/cbam']),
  '/insights/scope-3-purchases-freight': page('Scope 3 Purchased Goods and Freight Guide', 'Understand where purchased-goods emissions end and freight begins. Use a supplier invoice to check boundaries and reduce double counting.', 'Where do purchased goods end and freight emissions begin?', 'Check one supplier invoice before adding freight to your Scope 3 inventory.', 'ghg', 'WebPage', ['/insights','/advisory/ghg-accounting']),
  '/insights/workforce-reporting': page('ESG Workforce Data and Reporting Guide', 'Compare workforce and headcount figures consistently. Create shared definitions and source records across human resources and operations.', 'Which people are included in your workforce figures?', 'Give HR and operations a common definition before comparing headcounts.', 'brsr', 'WebPage', ['/insights','/advisory/brsr']),
  '/insights/brsr-evidence': page('BRSR Evidence and Reproducible ESG Indicators', 'Build traceable BRSR evidence by documenting who prepared each ESG indicator, the source records, reporting period, units and calculation method.', 'Can a colleague reproduce your BRSR figure?', 'Build a record of who prepared each indicator and how it was calculated.', 'brsr', 'WebPage', ['/insights','/advisory/brsr','/advisory/esg']),
  '/news': page('CBAM and ESG Regulatory News', 'Read regulatory updates for Indian exporters and sustainability teams, with links to the original official notices before making reporting decisions.', 'Regulatory briefing.', 'Updates for Indian exporters and sustainability teams. Check the original notice before making a reporting decision.', 'cbam', 'CollectionPage', ['/advisory/cbam','/insights','/academy/cbam']),
  '/faqs': page('CBAM, BRSR and GHG Accounting FAQs', 'Answers to common questions on EU CBAM, SEBI BRSR, Scope 1, 2 and 3, carbon project documentation and Kai Prakriti Academy.', 'Common questions.', 'Find answers to common ESG and reporting questions, including CBAM obligations, BRSR data, greenhouse gas accounting and learning.', 'hills', 'WebPage', ['/advisory','/academy','/contact']),
  '/contact': page('Contact Kai Prakriti for ESG Advisory and Learning', 'Contact Kai Prakriti in India to discuss your advisory brief, CBAM course interest or ESG team training. Keep confidential documents out of the first enquiry.', 'Contact us.', 'Use the form, email or WhatsApp to reach us directly. Please keep confidential files out of your first message.', 'hills', 'ContactPage', ['/advisory','/academy','/faqs']),
  '/about': page('About Our ESG Advisory and Learning Approach', 'Learn how Kai Prakriti coordinates practical ESG advisory and professional learning for Indian businesses, including scope, evidence and engagement responsibilities.', 'Practical sustainability, grounded in evidence.', 'Our services focus on advisory, preparation and learning, with clear engagement responsibilities.', 'hills', 'AboutPage', ['/advisory','/academy','/contact']),
  '/privacy': page('Privacy Information and Optional Choices', 'Information about enquiry and course-interest data, optional analytics, visit-context choices, access and privacy questions at Kai Prakriti.', 'Privacy and your choices.', 'Privacy notice draft for owner and legal review. Learn about optional tracking and enquiry details.', 'hills', 'WebPage', ['/contact','/about']),

};
export const PRIVATE_TITLES = {'/admin': 'Admin Dashboard — Kai Prakriti', '/admin-login': 'Admin Login — Kai Prakriti'};
export const BRAND_LOGO = '/assets/aistudio/Gemini_Generated_Image_k4gci8k4gci8k4gc_180c18ea.png';
export const PUBLIC_NAV = ['/', '/about', '/advisory', '/academy', '/insights', '/news', '/faqs', '/contact'];
export const SOCIAL_SOURCE = {
  hills: 'v14_hero_hills_1798197389087.jpg',
  cbam: 'v14_topic_cbam_1798197387055.jpg',
  brsr: 'v14_topic_brsr_1798197389668.jpg',
  ghg: 'v14_topic_ghg_1798197388074.jpg',
  carbon: 'v14_topic_carbon_1798197390313.jpg',
  academy: 'v14_topic_academy_1798197391807.jpg',
};

export function routeTitle(pathname) { return ROUTES[pathname]?.title ?? PRIVATE_TITLES[pathname] ?? 'Page not found | Kai Prakriti'; }
export function labels(pathname) {
  return pathname === '/' ? 'Home' : ({'/advisory':'Advisory','/academy':'Academy','/insights':'Insights','/news':'News','/faqs':'FAQs','/contact':'Contact'})[pathname] || ROUTES[pathname]?.heading || pathname;
}
export function structuredData(pathname) {
  const p=ROUTES[pathname]; if(!p) return undefined;
  const url=ORIGIN+pathname, orgId=ORIGIN+'/#organization', siteId=ORIGIN+'/#website';
  const organization = {
    '@type':'Organization','@id':orgId,name:org,url:ORIGIN+'/',logo:ORIGIN+BRAND_LOGO,
    email:'operations@kaiprakriti.com',telephone:'+91 8077256498',sameAs:['https://www.linkedin.com/company/kaiprakriti-esg-advisory/'],
  };
  const website={'@type':'WebSite','@id':siteId,name:org,url:ORIGIN+'/',publisher:{'@id':orgId},inLanguage:'en-IN'};
  const webPage={'@type':p.kind==='Service'?'WebPage':p.kind,'@id':url+'#webpage',url,name:p.title,description:p.description,isPartOf:{'@id':siteId},publisher:{'@id':orgId},inLanguage:'en-IN',primaryImageOfPage:{'@type':'ImageObject',url:ORIGIN+p.image}};
  const graph=[organization,website,webPage];
  if(pathname!=='/') {
    const paths=['/',...(pathname.split('/').filter(Boolean).length>1?['/'+pathname.split('/')[1]]:[]),pathname];
    const crumbId=url+'#breadcrumbs';
    webPage.breadcrumb={'@id':crumbId};
    graph.push({'@type':'BreadcrumbList','@id':crumbId,itemListElement:paths.map((path,i)=>({'@type':'ListItem',position:i+1,name:labels(path),item:ORIGIN+path}))});
  }
  if(p.kind==='Service') {
    const serviceId=url+'#service'; webPage.mainEntity={'@id':serviceId};
    graph.push({'@type':'Service','@id':serviceId,name:p.heading,serviceType:p.heading,description:p.description,provider:{'@id':orgId},areaServed:{'@type':'Country',name:'India'},url});
  }
  return {'@context':'https://schema.org','@graph':graph};
}
