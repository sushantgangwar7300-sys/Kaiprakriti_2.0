import React from 'react';
import { V14_ADVISORY_SERVICES, V14_INSIGHTS } from './data/v14Content';
// V14 Frontend Pages (18 linked routes)
import { V14HomePage } from './pages/v14/V14HomePage';
import { V14AdvisoryPage } from './pages/v14/V14AdvisoryPage';
import { V14AdvisoryDetailPage } from './pages/v14/V14AdvisoryDetailPage';
import { V14AcademyPage } from './pages/v14/V14AcademyPage';
import { V14AcademyCbamPage } from './pages/v14/V14AcademyCbamPage';
import { V14InsightsPage } from './pages/v14/V14InsightsPage';
import { V14InsightDetailPage } from './pages/v14/V14InsightDetailPage';
import { V14NewsPage } from './pages/v14/V14NewsPage';
import { V14FaqsPage } from './pages/v14/V14FaqsPage';
import { V14ContactPage } from './pages/v14/V14ContactPage';

import {V14AboutPage} from './pages/v14/V14AboutPage';
import {V14PrivacyPage} from './pages/v14/V14PrivacyPage';
export function PublicRoute({pathname,search='',onNavigate}:{pathname:string;search?:string;onNavigate:(path:string)=>void}) {
  let view: React.ReactNode;

  if (pathname === '/') {
    view = <V14HomePage onNavigate={onNavigate} />;
  } else if (pathname === '/advisory') {
    view = <V14AdvisoryPage onNavigate={onNavigate} />;
  } else if (pathname.startsWith('/advisory/')) {
    const slug = pathname.slice('/advisory/'.length);
    const service = V14_ADVISORY_SERVICES.find((s) => s.slug === slug);
    view = service ? (
      <V14AdvisoryDetailPage service={service} onNavigate={onNavigate} />
    ) : (
      <V14AdvisoryPage onNavigate={onNavigate} />
    );
  } else if (pathname === '/academy') {
    view = <V14AcademyPage onNavigate={onNavigate} />;
  } else if (pathname === '/academy/cbam') {
    view = <V14AcademyCbamPage onNavigate={onNavigate} />;
  } else if (pathname === '/insights') {
    view = <V14InsightsPage onNavigate={onNavigate} />;
  } else if (pathname.startsWith('/insights/')) {
    const slug = pathname.slice('/insights/'.length);
    const insight = V14_INSIGHTS.find((i) => i.slug === slug);
    view = insight ? (
      <V14InsightDetailPage insight={insight} onNavigate={onNavigate} />
    ) : (
      <V14InsightsPage onNavigate={onNavigate} />
    );
  } else if (pathname === '/news') {
    view = <V14NewsPage onNavigate={onNavigate} />;
  } else if (pathname === '/faqs') {
    view = <V14FaqsPage onNavigate={onNavigate} />;
  } else if (pathname === '/about') {
    view = <V14AboutPage onNavigate={onNavigate} />;
  } else if (pathname === '/privacy') {
    view = <V14PrivacyPage onNavigate={onNavigate} />;
  } else if (pathname === '/contact') {
    view = <V14ContactPage queryString={search} onNavigate={onNavigate} />;
  } else {
    view = <V14HomePage onNavigate={onNavigate} />;
  }

  return <div className="kp-v14">{view}</div>;
}
