import React, {useEffect,useState} from 'react';
import {getAnalyticsConsent,setAnalyticsConsent,ANALYTICS_CONSENT_CHANGED,ANALYTICS_CHOICE_KEY,resetConsentFromOtherTab} from '../../services/analyticsConsent';

export const AnalyticsCookieConsent: React.FC<{settings?:boolean}> = ({settings=false})=>{
  const [choice,setChoice]=useState(getAnalyticsConsent);
  const [error,setError]=useState(false);
  useEffect(()=>{
    const reload=()=>setChoice(getAnalyticsConsent());
    const storage=(e:StorageEvent)=>{if(e.key===ANALYTICS_CHOICE_KEY||e.key===null){resetConsentFromOtherTab();reload()}};
    window.addEventListener(ANALYTICS_CONSENT_CHANGED,reload);
    window.addEventListener('storage',storage);
    return()=>{window.removeEventListener(ANALYTICS_CONSENT_CHANGED,reload);window.removeEventListener('storage',storage)};
  },[]);
  const choose=(c:'granted'|'denied')=>{const saved=setAnalyticsConsent(c);setError(c==='granted'&&!saved);setChoice(getAnalyticsConsent());};
  const description='Essential security cookies support website functions. With your permission, Google Analytics uses first-party analytics cookies to measure visits, returning visitors and device trends. A successful enquiry is counted only if you also opt in on the form, without contact details. No advertising cookies are enabled by this setting. Your choice lasts up to 180 days and can be changed here.';
  if (settings) return <div className="kp-journey-settings" data-testid="analytics-cookie-settings" style={{marginBlock:16,fontSize:13}}><strong>Analytics cookies: {choice==='granted'?'On':'Off'}</strong><p style={{marginBlock:6}}>{description}</p>
    <button type="button" style={{textDecoration:'underline',cursor:'pointer'}} onClick={()=>choose(choice==='granted'?'denied':'granted')}>{choice==='granted'?'Withdraw analytics consent':'Allow analytics cookies'}</button>
    {error&&<p role="status">Preference storage is unavailable. Analytics remains off.</p>}</div>;
  if(choice!=='unset')return null;
  return <section role="region" aria-label="Analytics cookie choices" data-testid="analytics-cookie-consent" style={{position:'relative',zIndex:2,margin:'0 auto 12px',maxWidth:1050,border:'1px solid #c5d5cb',borderRadius:12,padding:'12px 16px',background:'#f6faf6',color:'#264143',fontSize:13,lineHeight:1.45,display:'flex',flexWrap:'wrap',alignItems:'center',gap:12}}>
    <p style={{flex:'1 1 280px',margin:0}}><strong>Cookie preferences.</strong> {description} Change your choice in the footer at any time.</p>
    <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
      <button type="button" style={{border:'1px solid #264143',borderRadius:8,padding:'9px 12px',color:'#264143',background:'white',cursor:'pointer'}} onClick={()=>choose('denied')}>Essential only</button>
      <button type="button" style={{border:'1px solid #264143',borderRadius:8,padding:'9px 12px',color:'#264143',background:'white',cursor:'pointer'}} onClick={()=>choose('granted')}>Allow analytics cookies</button>
    </div>{error&&<p role="status">Preference storage is unavailable. Analytics remains off.</p>}
  </section>;
};
