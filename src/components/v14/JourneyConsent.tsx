import React, { useEffect, useState } from 'react';
import {
  disableJourney, enableJourney, getJourneyConsent, JOURNEY_CHANGED,
  recordJourneyPage, recordJourneyLink, type JourneyConsent as JourneyConsentState,
} from '../../services/leadJourney';

export const JourneyConsent: React.FC<{ currentPath: string; settings?: boolean }> = ({ currentPath, settings = false }) => {
  const [choice, setChoice] = useState<JourneyConsentState>(() => getJourneyConsent());
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    recordJourneyPage(currentPath);
    setChoice(getJourneyConsent());
  }, [currentPath]);
  useEffect(() => {
    const refresh = () => setChoice(getJourneyConsent());
    window.addEventListener(JOURNEY_CHANGED, refresh);
    const timer = window.setInterval(refresh, 15000);
    return () => {
      window.removeEventListener(JOURNEY_CHANGED, refresh);
      window.clearInterval(timer);
    };
  }, []);
  useEffect(() => {
    if (settings || choice !== 'active') return;
    const onClick = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest('a[href]');
      const href = anchor?.getAttribute('href');
      if (href) recordJourneyLink(currentPath, href);
    };
    // Capture before client-router navigation. Only allowlisted target links are kept.
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [settings, choice, currentPath]);
  const allow = () => setUnavailable(!enableJourney(currentPath));
  if (settings) {
    return <div className="kp-journey-settings" style={{ marginBlock: 16, fontSize: 13 }}>
      <strong>Visit context sharing: {choice === 'active' ? 'On' : 'Off'}</strong>
      <p style={{ marginBlock: 6 }}>Optional. When enabled, this session's public page visits, contact and academy link clicks, approximate device and country, known referring domain and times may be linked to a form enquiry. It expires after 30 minutes; no form typing, private pages or exact location are tracked.</p>
      <button type="button" onClick={choice === 'active' ? () => disableJourney() : allow}
        style={{ textDecoration: 'underline', cursor: 'pointer' }}>
        {choice === 'active' ? 'Stop visit context sharing' : 'Allow visit context sharing'}
      </button>
      {unavailable && <p role="status">Visit context sharing is unavailable in this browser.</p>}
    </div>;
  }
  if (choice !== 'unset') return null;
  return (
    <section aria-label="Optional visit context sharing" style={{
      position: 'relative', zIndex: 2, margin: '0 auto 12px', maxWidth: 1050,
      border: '1px solid #c5d5cb', borderRadius: 12, padding: '12px 16px',
      background: '#f6faf6', color: '#264143', fontSize: 13, lineHeight: 1.45,
      display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12,
    }}>
      <p style={{ flex: '1 1 280px', margin: 0 }}>
        <strong>Optional: share your visit context.</strong>{' '}
        For up to 30 minutes, share public pages visited, contact and academy link clicks, visit times, device, approximate country and known referring domain with an enquiry you submit. No typing or precise location is recorded. Your enquiry works either way; change your choice in the footer.
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button type="button" onClick={allow} style={{ border: '1px solid #264143', borderRadius: 8, padding: '7px 12px', color: '#264143', background: 'white', cursor: 'pointer' }}>Allow visit context</button>
        <button type="button" onClick={disableJourney} style={{ border: '1px solid #264143', borderRadius: 8, padding: '7px 12px', color: '#264143', background: 'white', cursor: 'pointer' }}>No thanks</button>
      </div>
      {unavailable && <p role="status">Visit context sharing is unavailable in this browser.</p>}
    </section>
  );
};