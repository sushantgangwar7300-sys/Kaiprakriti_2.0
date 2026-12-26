/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { PageId } from './types';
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

// Preserved Admin Portal Pages
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { adminLogoutV15, checkAdminSessionV15, V15_OPERATOR_RECHECK } from './services/v15Api';
import { trackPublicPage } from './services/ga4Pageview';
import { ANALYTICS_CONSENT_CHANGED, ANALYTICS_CHOICE_KEY, resetConsentFromOtherTab } from './services/analyticsConsent';

const LEGACY_HTML_ROUTES: Record<string, string> = {
  '/index.html': '/',
  '/advisory.html': '/advisory',
  '/advisory-cbam.html': '/advisory/cbam',
  '/advisory-brsr.html': '/advisory/brsr',
  '/advisory-ghg-accounting.html': '/advisory/ghg-accounting',
  '/advisory-carbon-projects.html': '/advisory/carbon-projects',
  '/advisory-esg-training.html': '/advisory/esg-training',
  '/advisory-esg.html': '/advisory/esg',
  '/academy.html': '/academy',
  '/academy-cbam.html': '/academy/cbam',
  '/insights.html': '/insights',
  '/insights-cbam-buyer-request.html': '/insights/cbam-buyer-request',
  '/insights-scope-3-purchases-freight.html': '/insights/scope-3-purchases-freight',
  '/insights-workforce-reporting.html': '/insights/workforce-reporting',
  '/insights-brsr-evidence.html': '/insights/brsr-evidence',
  '/news.html': '/news',
  '/faqs.html': '/faqs',
  '/contact.html': '/contact',
};

function normalizePath(rawPath: string): string {
  const withoutHash = rawPath.split('#')[0] || '/';
  const cleaned = withoutHash.length > 1 && withoutHash.endsWith('/')
    ? withoutHash.slice(0, -1)
    : withoutHash;
  return LEGACY_HTML_ROUTES[cleaned] ?? cleaned;
}

function getPageTitle(pathname: string): string {
  if (pathname === '/') return 'Kai Prakriti — Sustainability & ESG Advisory';
  if (pathname === '/advisory') return 'Advisory Services — Kai Prakriti';
  if (pathname.startsWith('/advisory/')) {
    const slug = pathname.slice('/advisory/'.length);
    const service = V14_ADVISORY_SERVICES.find((s) => s.slug === slug);
    return service ? `${service.title} — Kai Prakriti` : 'Advisory Services — Kai Prakriti';
  }
  if (pathname === '/academy') return 'Academy — Kai Prakriti';
  if (pathname === '/academy/cbam') return 'CBAM Masterclass — Kai Prakriti Academy';
  if (pathname === '/insights') return 'Insights — Kai Prakriti';
  if (pathname.startsWith('/insights/')) {
    const slug = pathname.slice('/insights/'.length);
    const insight = V14_INSIGHTS.find((i) => i.slug === slug);
    return insight ? `${insight.title} — Kai Prakriti` : 'Insights — Kai Prakriti';
  }
  if (pathname === '/news') return 'News — Kai Prakriti';
  if (pathname === '/faqs') return 'FAQs — Kai Prakriti';
  if (pathname === '/contact') return 'Contact — Kai Prakriti';
  if (pathname === '/admin-login') return 'Admin Login — Kai Prakriti';
  if (pathname === '/admin') return 'Admin Dashboard — Kai Prakriti';
  return 'Kai Prakriti — Sustainability & ESG Advisory';
}

function mapAdminPageToPath(page: PageId): string {
  switch (page) {
    case 'services':
      return '/advisory';
    case 'blog':
      return '/insights';
    case 'contact':
      return '/contact';
    case 'admin':
      return '/admin';
    case 'admin-login':
      return '/admin-login';
    case 'about':
    case 'home':
    default:
      return '/';
  }
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? normalizePath(window.location.pathname) : '/'
  );
  const [search, setSearch] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.search : ''
  );

  // Server-confirmed session; a stale browser flag never unlocks private data.
  const [adminGate, setAdminGate] = useState<'checking' | 'ready' | 'signin' | 'error'>('checking');
  const [sessionNotice, setSessionNotice] = useState('');
  const [sessionRetry, setSessionRetry] = useState(0);
  useEffect(() => {
    if (pathname !== '/admin') return;
    let alive = true;
    let generation = 0;
    const verify = async (initial = false) => {
      const current = ++generation;
      if (initial) setAdminGate('checking');
      try {
        const allowed = await checkAdminSessionV15();
        if (!alive || current !== generation) return;
        if (allowed) { setAdminGate('ready'); setSessionNotice(''); }
        else {
          try { localStorage.removeItem('kai_prakriti_admin_auth'); } catch {}
          setSessionNotice('Sign in securely to open your dashboard. If your session expired, simply sign in again.');
          setAdminGate('signin');
        }
      } catch {
        if (!alive || current !== generation) return;
        setSessionNotice('Unable to verify your session. Check your connection and try again.');
        setAdminGate('error');
      }
    };
    const refresh = () => { if (document.visibilityState === 'visible') void verify(); };
    const interval = window.setInterval(refresh, 60_000);
    window.addEventListener('focus', refresh);
    window.addEventListener(V15_OPERATOR_RECHECK, refresh);
    document.addEventListener('visibilitychange', refresh);
    void verify(true);
    return () => {
      alive = false;
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
      window.removeEventListener(V15_OPERATOR_RECHECK, refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [pathname, sessionRetry]);

  // Sync browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      const nextPath = normalizePath(window.location.pathname);
      if (nextPath === '/admin') { setAdminGate('checking'); setSessionRetry(n=>n+1); }
      setPathname(nextPath);
      setSearch(window.location.search);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Ensure canonical path if a legacy .html URL is visited directly
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const raw = window.location.pathname;
    const normalized = normalizePath(raw);
    if (raw !== normalized) {
      window.history.replaceState({}, '', `${normalized}${window.location.search}${window.location.hash}`);
    }
  }, []);

  // Update document title & GA4 pageview on public route changes only (never track /admin* or PII)
  useEffect(() => {
    const title = getPageTitle(pathname);
    document.title = title;

    const refreshAnalytics = () => trackPublicPage(pathname, title);
    const onStorage = (event: StorageEvent) => { if (event.key === ANALYTICS_CHOICE_KEY || event.key === null) { resetConsentFromOtherTab(); refreshAnalytics(); } };
    refreshAnalytics();
    window.addEventListener(ANALYTICS_CONSENT_CHANGED, refreshAnalytics);
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', refreshAnalytics);
    return () => { window.removeEventListener(ANALYTICS_CONSENT_CHANGED, refreshAnalytics); window.removeEventListener('storage', onStorage); window.removeEventListener('focus', refreshAnalytics); };
  }, [pathname]);

  const navigate = useCallback((target: string) => {
    if (!target) return;
    if (/^(mailto:|tel:|https?:\/\/)/.test(target)) {
      window.location.href = target;
      return;
    }

    const qIdx = target.indexOf('?');
    const hashIdx = target.indexOf('#');
    const pathEnd = qIdx >= 0 ? qIdx : hashIdx >= 0 ? hashIdx : target.length;
    const rawPath = target.slice(0, pathEnd) || '/';
    const rest = target.slice(pathEnd);
    const nextSearch = qIdx >= 0 ? (hashIdx > qIdx ? target.slice(qIdx, hashIdx) : target.slice(qIdx)) : '';
    const nextHash = hashIdx >= 0 ? target.slice(hashIdx) : '';
    const nextPath = normalizePath(rawPath);
    const fullUrl = `${nextPath}${rest}`;

    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', fullUrl);
    }
    if (nextPath === '/admin') { setAdminGate('checking'); setSessionRetry(n=>n+1); }
    setPathname(nextPath);
    setSearch(nextSearch);

    if (nextHash) {
      window.setTimeout(() => {
        const el = document.getElementById(nextHash.slice(1));
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
        } else {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }, 40);
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleAdminNavigate = useCallback(
    (page: PageId) => {
      navigate(mapAdminPageToPath(page));
    },
    [navigate]
  );

  const handleAdminLoginSuccess = () => {
    setAdminGate('checking');
    setSessionNotice('');
    navigate('/admin');
  };

  const handleAdminLogout = () => {
    void adminLogoutV15();
    setAdminGate('signin');
    try {
      localStorage.removeItem('kai_prakriti_admin_auth');
    } catch {
      // ignore storage errors
    }
    navigate('/');
  };

  // Admin routes render outside .kp-v14 so Tailwind admin UI stays untouched
  if (pathname === '/admin-login') {
    return (
      <div className="min-h-screen w-full bg-white text-[#2F3020] font-sans">
        <AdminLoginPage
          theme="verdant"
          mode="light"
          onLoginSuccess={handleAdminLoginSuccess}
          onNavigate={handleAdminNavigate}
        />
      </div>
    );
  }

  if (pathname === '/admin') {
    return (
      <div className="min-h-screen w-full bg-white text-[#2F3020] font-sans">
        {adminGate === 'checking' ? (
          <div role="status" className="p-8 text-center text-[#264143]">Verifying your secure session…</div>
        ) : adminGate === 'error' ? (
          <div role="alert" className="p-8 text-center text-[#264143] space-y-4"><p>{sessionNotice}</p><button type="button" className="px-4 py-3 rounded-xl bg-[#264143] text-white" onClick={() => setSessionRetry(n=>n+1)}>Retry secure session</button><a href="/admin-login" className="block underline">Open login page</a></div>
        ) : adminGate === 'ready' ? (
          <AdminDashboardPage
            theme="verdant"
            mode="light"
            onLogout={handleAdminLogout}
            onNavigate={handleAdminNavigate}
          />
        ) : (
          <AdminLoginPage
            notice={sessionNotice}
            theme="verdant"
            mode="light"
            onLoginSuccess={handleAdminLoginSuccess}
            onNavigate={handleAdminNavigate}
          />
        )}
      </div>
    );
  }

  // V14 Route Resolution
  let view: React.ReactNode;

  if (pathname === '/') {
    view = <V14HomePage onNavigate={navigate} />;
  } else if (pathname === '/advisory') {
    view = <V14AdvisoryPage onNavigate={navigate} />;
  } else if (pathname.startsWith('/advisory/')) {
    const slug = pathname.slice('/advisory/'.length);
    const service = V14_ADVISORY_SERVICES.find((s) => s.slug === slug);
    view = service ? (
      <V14AdvisoryDetailPage service={service} onNavigate={navigate} />
    ) : (
      <V14AdvisoryPage onNavigate={navigate} />
    );
  } else if (pathname === '/academy') {
    view = <V14AcademyPage onNavigate={navigate} />;
  } else if (pathname === '/academy/cbam') {
    view = <V14AcademyCbamPage onNavigate={navigate} />;
  } else if (pathname === '/insights') {
    view = <V14InsightsPage onNavigate={navigate} />;
  } else if (pathname.startsWith('/insights/')) {
    const slug = pathname.slice('/insights/'.length);
    const insight = V14_INSIGHTS.find((i) => i.slug === slug);
    view = insight ? (
      <V14InsightDetailPage insight={insight} onNavigate={navigate} />
    ) : (
      <V14InsightsPage onNavigate={navigate} />
    );
  } else if (pathname === '/news') {
    view = <V14NewsPage onNavigate={navigate} />;
  } else if (pathname === '/faqs') {
    view = <V14FaqsPage onNavigate={navigate} />;
  } else if (pathname === '/contact') {
    view = <V14ContactPage queryString={search} onNavigate={navigate} />;
  } else {
    view = <V14HomePage onNavigate={navigate} />;
  }

  return <div className="kp-v14">{view}</div>;
}
