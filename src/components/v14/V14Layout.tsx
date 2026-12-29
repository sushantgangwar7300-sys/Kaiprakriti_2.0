import React, { useEffect, useState } from 'react';
import { V14_NAV_ITEMS } from '../../data/v14Content';
import { V14PrivacyPreferences } from './V14PrivacyPreferences';

const UPLOADED_LOGO_URL = '/media/logo-256.webp';
export const GMAIL_COMPOSE_URL =
  'https://mail.google.com/mail/?view=cm&fs=1&to=operations@kaiprakriti.com';

export interface V14NavProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function isNavActive(itemPath: string, currentPath: string): boolean {
  if (itemPath === '/') return currentPath === '/';
  return currentPath === itemPath || currentPath.startsWith(`${itemPath}/`);
}

export const V14Logo: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => (
  <a
    className="logo"
    href="/"
    onClick={(e) => {
      e.preventDefault();
      onNavigate('/');
    }}
  >
    <span className="logo-badge">
      <img
        className="logo-img"
        src={UPLOADED_LOGO_URL}
        alt="Kai Prakriti logo" width={48} height={48}
        referrerPolicy="no-referrer"
      />
    </span>
    <span className="logo-wordmark">Kai Prakriti</span>
  </a>
);

export const V14NavBar: React.FC<V14NavProps> = ({ currentPath, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [currentPath]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleNavClick = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <>
    <a className="kp-launch-banner" href="/academy/cbam#cbam-interest" aria-label="CBAM Practical Masterclass launching soon — register your interest" onClick={e=>{e.preventDefault();handleNavClick('/academy/cbam#cbam-interest')}}>
      <span className="kp-launch-track" aria-hidden="true">
        {[0,1].map(group=><span className="kp-launch-group" key={group}>{[0,1,2,3].map(i=><span key={i}>CBAM Practical Masterclass launching soon</span>)}</span>)}
      </span>
    </a>
    <nav className="kp-nav" aria-label="Main">
      <a
        className="kp-nav-spacer kp-nav-whatsapp"
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat directly on WhatsApp (+91 8077256498)"
        title="Chat on WhatsApp"
      >
        <WhatsAppIcon size={23} />
      </a>
      <V14Logo onNavigate={handleNavClick} />
      <div className="kp-nav-links">
        {V14_NAV_ITEMS.map((item) => (
          <a
            key={item.path}
            href={item.path}
            aria-current={isNavActive(item.path, currentPath) ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick(item.path);
            }}
          >
            {item.label}
          </a>
        ))}
      </div>
      <a
        className="pill kp-nav-cta"
        href="/contact"
        aria-current={currentPath === '/contact' ? 'page' : undefined}
        onClick={(e) => {
          e.preventDefault();
          handleNavClick('/contact');
        }}
      >
        Contact ↗
      </a>
      <button
        type="button"
        className="kp-mobile-toggle"
        aria-expanded={mobileOpen}
        aria-controls="kp-mobile-menu"
        aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
        onClick={() => setMobileOpen((prev) => !prev)}
      >
        {mobileOpen ? (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        )}
      </button>

      {mobileOpen && (
        <div id="kp-mobile-menu" className="kp-mobile-dropdown">
          {V14_NAV_ITEMS.map((item) => (
            <a
              key={item.path}
              href={item.path}
              aria-current={isNavActive(item.path, currentPath) ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                handleNavClick(item.path);
              }}
            >
              {item.label}
            </a>
          ))}
          <a
            className="pill kp-mobile-cta"
            href="/contact"
            aria-current={currentPath === '/contact' ? 'page' : undefined}
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('/contact');
            }}
          >
            Contact ↗
          </a>
        </div>
      )}
    </nav>
    <V14PrivacyPreferences currentPath={currentPath}/>
    </>
  );
};

export const LINKEDIN_URL = 'https://www.linkedin.com/company/kaiprakriti-esg-advisory/';
export const WHATSAPP_URL = 'https://wa.me/918077256498';

export const LinkedInIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <path d="M19 3A2 2 0 0 1 21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
  </svg>
);

export const WhatsAppIcon: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden="true">
    <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.82 14.08c-.24.68-1.42 1.3-1.95 1.38-.5.07-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.19-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.15.12.32.02.51-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.75 1.24 1.61 2 1.1.98 2.03 1.29 2.32 1.43.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38Z" />
  </svg>
);

export const V14Footer: React.FC<{
  onNavigate: (path: string) => void;
}> = ({ onNavigate }) => {
  const link = (path: string, label: string) => (
    <a
      href={path}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(path);
      }}
    >
      {label}
    </a>
  );

  return (
    <>
      <footer className="firm">
        <div className="footgrid">
          <div>
            <V14Logo onNavigate={onNavigate} />
            <p>ESG advisory and professional learning for businesses in India.</p>
            {link('/contact?type=advisory', 'Request a consultation ↗')}
            <div className="footer-socials" aria-label="Kai Prakriti social links">
              <a
                className="social-icon linkedin"
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Kai Prakriti on LinkedIn"
                title="LinkedIn — Kai Prakriti"
              >
                <LinkedInIcon size={18} />
              </a>
              <a
                className="social-icon whatsapp"
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat with Kai Prakriti on WhatsApp"
                title="WhatsApp — +91 8077256498"
              >
                <WhatsAppIcon size={18} />
              </a>
            </div>
          </div>
          <div>
            <h2>Expertise</h2>
            {link('/advisory', 'Advisory')}
            {link('/advisory/cbam', 'CBAM readiness')}
            {link('/advisory/brsr', 'BRSR reporting')}
            {link('/advisory/ghg-accounting', 'Carbon accounting')}
          </div>
          <div>
            <h2>Learn</h2>
            {link('/academy', 'Academy')}
            {link('/insights', 'Field guides')}
            {link('/news', 'News')}
            {link('/faqs', 'FAQs')}
            {link('/about', 'About')}
            {link('/privacy', 'Privacy')}
          </div>
          <div>
            <h2>Official correspondence</h2>
            <a href={GMAIL_COMPOSE_URL} target="_blank" rel="noopener noreferrer">
              operations@kaiprakriti.com
            </a>
            <a
              className="footer-channel-link"
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon size={16} />
              <span>WhatsApp +91 8077256498 ↗</span>
            </a>
            {link('/contact', 'Contact us')}
            <span>India</span>
          </div>
        </div>
        <V14PrivacyPreferences currentPath={typeof window !== 'undefined' ? window.location.pathname : '/'} settings />
        <div className="baseline">
          <div className="kp-footer-identity"><span>© Kai Prakriti</span><span className="kp-footer-legal">Kaiprakriti Sustainability Advisory</span></div>

          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
          >
            Home ↑
          </a>
        </div>
      </footer>

      <a
        className="kp-wa-fab"
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat directly on WhatsApp (+91 8077256498)"
        title="Chat on WhatsApp"
      >
        <WhatsAppIcon size={26} />
      </a>
    </>
  );
};
