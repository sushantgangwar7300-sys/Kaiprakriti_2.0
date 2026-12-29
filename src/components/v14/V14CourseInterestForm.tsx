import React, { useRef, useState, useEffect } from 'react';
import { submitV15Lead } from '../../services/v15Api';
import { snapshotJourney } from '../../services/leadJourney';
import { reportLeadConversion } from '../../services/leadConversion';
import { WHATSAPP_URL } from './V14Layout';

const LABELS = { cbam:'CBAM · In development', ghg:'GHG accounting · Future interest', brsr:'BRSR · Future interest', esg:'ESG · Future interest' };
type Topic = keyof typeof LABELS;
export const V14CourseInterestForm: React.FC<{sourceLabel?:string}> = () => {
  const [topic,setTopic]=useState<Topic>('cbam');
  const [name,setName]=useState('');
  const [phone,setPhone]=useState('');
  const [email,setEmail]=useState('');
  const [consent,setConsent]=useState(false);
  const [conversionConsent,setConversionConsent]=useState(false);
  const [website,setWebsite]=useState('');
  const [request,setRequest]=useState(()=>crypto.randomUUID());
  const [submitting,setSubmitting]=useState(false);
  const [error,setError]=useState('');
  const [saved,setSaved]=useState<{ref:string;topic:Topic;email:string}|null>(null);
  const thanks=useRef<HTMLDivElement>(null);
  const busy=useRef(false);
  useEffect(()=>{if(saved)thanks.current?.focus();},[saved]);
  const reset=()=>{setRequest(crypto.randomUUID());setError('');};
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(busy.current)return;
    const cleanPhone=phone.trim().replace(/[() .\-]/g,'').replace(/\s/g,'');
    if(!name.trim()||!email.trim()||!consent){setError('Enter your name and email, and agree to course launch updates.');return;}
    if(!/^\+?[0-9]{7,15}$/.test(cleanPhone)){setError('Enter a valid phone number with 7–15 digits, including country code if applicable.');return;}
    const current=window.location.pathname.replace(/\/+$/,'')||'/';
    const source=['/','/academy','/academy/cbam'].includes(current)?current:'/';
    busy.current=true;setSubmitting(true);setError('');
    try{
      const res=await submitV15Lead({name:name.trim(),phone:cleanPhone,email:email.trim(),category:'academy',source,topic,consent:true,website,request,journey:snapshotJourney(source),message:''});
      if(!res.saved)throw Error('Your interest could not be saved. Please try again.');
      reportLeadConversion(res,{category:'academy',topic,source},conversionConsent);
      setSaved({ref:res.ref||'saved',email:email.trim(),topic});setName('');setPhone('');setEmail('');setConsent(false);setConversionConsent(false);setWebsite('');reset();
    }catch(err){setError(err instanceof Error?err.message:'Unable to save your interest request.');}
    finally{busy.current=false;setSubmitting(false);}
  }
  if(saved)return <div ref={thanks} className="interest interest-thanks" role="status" tabIndex={-1}><h2>Thank you.</h2><p>Your course interest has been saved. This does not enrol you or charge a fee.</p><dl className="thanks-summary"><div className="thanks-row"><dt>Reference ID</dt><dd>#{saved.ref}</dd></div><div className="thanks-row"><dt>Course topic</dt><dd>{LABELS[saved.topic]}</dd></div><div className="thanks-row"><dt>Email</dt><dd>{saved.email}</dd></div></dl><button type="button" className="pill" onClick={()=>{setSaved(null);reset();}}>Register another interest</button><p><a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">WhatsApp +91 8077256498 ↗</a></p></div>;
  return <form className="interest" onSubmit={submit} aria-label="Course launch interest">
    <h2>Course interest</h2><p>Get an email when launch details are confirmed. No enrolment or payment. Enter your name, email, phone number and course choice.</p>
    <input type="text" name="website" hidden aria-hidden="true" tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)}/>
    <label>Course topic<select name="topic" required value={topic} disabled={submitting} onChange={e=>{setTopic(e.target.value as Topic);reset();}}>{Object.entries(LABELS).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
    <label>Name <input type="text" name="name" autoComplete="name" maxLength={120} required value={name} disabled={submitting} onChange={e=>{setName(e.target.value);reset();}}/></label>
    <label>Email <input type="email" name="email" autoComplete="email" maxLength={180} required value={email} disabled={submitting} onChange={e=>{setEmail(e.target.value);reset();}}/></label>
    <label>Phone Number <input type="tel" name="phone" autoComplete="tel" inputMode="tel" maxLength={32} placeholder="+91 98765 43210" required value={phone} disabled={submitting} onChange={e=>{setPhone(e.target.value);reset();}}/></label>
    <p className="kp-form-privacy">We use your name, email and phone number to manage your course interest and send the selected launch updates. <a href="/privacy">Read our privacy information</a>.</p>
    <label className="check"><input type="checkbox" name="consent" required checked={consent} disabled={submitting} onChange={e=>{setConsent(e.target.checked);setError('');}}/><span>I agree to receive email updates about the selected course.</span></label>
    <label className="check"><input type="checkbox" name="conversionAnalytics" checked={conversionConsent} disabled={submitting} onChange={e=>setConversionConsent(e.target.checked)}/><span>Optional: count this saved enquiry in Google Analytics only when analytics cookies are allowed. No contact details or reference ID are sent.</span></label>
    <button type="submit" className="pill" disabled={submitting}>{submitting?'Saving…':'Register interest ↗'}</button>{error&&<output role="alert">{error}</output>}
  </form>;
};
