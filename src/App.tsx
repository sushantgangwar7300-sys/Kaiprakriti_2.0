/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { PageId } from './types';

import { PublicRoute } from './PublicRoute';

// Preserved Admin Portal Pages
const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage').then(m => ({ default: m.AdminLoginPage })));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage').then(m => ({ default: m.AdminDashboardPage })));
import { adminLogoutV15, checkAdminSessionV15, V15_OPERATOR_RECHECK } from './services/v15Api';
import { trackPublicPage } from './services/ga4Pageview';
import { ANALYTICS_CONSENT_CHANGED, ANALYTICS_CHOICE_KEY, resetConsentFromOtherTab } from './services/analyticsConsent';
import { routeTitle } from './seo/routes.mjs';
import { applyRouteSeo } from './seo/runtime';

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
    const title = routeTitle(pathname);
    applyRouteSeo(pathname);
    document.getElementById('root')?.setAttribute('data-kp-mounted','true');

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
        <Suspense fallback={<div role="status" className="p-8 text-center">Loading secure portal…</div>}>
        <AdminLoginPage
          theme="verdant"
          mode="light"
          onLoginSuccess={handleAdminLoginSuccess}
          onNavigate={handleAdminNavigate}
        />
        </Suspense>
      </div>
    );
  }

  if (pathname === '/admin') {
    return (
      <div className="min-h-screen w-full bg-white text-[#2F3020] font-sans">
        <Suspense fallback={<div role="status" className="p-8 text-center">Loading secure portal…</div>}>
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
        </Suspense>
      </div>
    );
  }

  return <PublicRoute pathname={pathname} search={search} onNavigate={navigate}/>;
}
