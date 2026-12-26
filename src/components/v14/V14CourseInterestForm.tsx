import React, { useEffect, useRef, useState } from 'react';
import { submitV15Lead } from '../../services/v15Api';
import { snapshotJourney } from '../../services/leadJourney';
import { reportLeadConversion } from '../../services/leadConversion';
import { WHATSAPP_URL } from './V14Layout';

interface SubmittedInterest {
  refId: string;
  topicLabel: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  message: string;
}

const TOPIC_LABELS: Record<string, string> = {
  cbam: 'CBAM · In development',
  ghg: 'GHG accounting · Future interest',
  brsr: 'BRSR · Future interest',
  esg: 'ESG · Future interest',
};

export const V14CourseInterestForm: React.FC<{ sourceLabel?: string }> = ({
  sourceLabel = 'Academy Course Interest Form',
}) => {
  const [topic, setTopic] = useState<'cbam' | 'ghg' | 'brsr' | 'esg'>('cbam');
  const [learner, setLearner] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [conversionConsent, setConversionConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState('');
  const [submitted, setSubmitted] = useState<SubmittedInterest | null>(null);
  const thanksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (submitted) {
      thanksRef.current?.focus();
    }
  }, [submitted]);

  const resetRequest = () => {
    setRequestId(crypto.randomUUID());
    setStatus('');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    if (!learner.trim()) {
      setStatus('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setStatus('Please enter a valid email address.');
      return;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (!phone.trim() || phoneDigits.length < 7) {
      setStatus('Please enter a valid phone number.');
      return;
    }
    if (!role.trim()) {
      setStatus('Please enter your professional role.');
      return;
    }
    if (!consent) {
      setStatus('Please confirm you agree to receive course updates.');
      return;
    }

    const topicLabel = TOPIC_LABELS[topic] || topic;
    const cleanName = learner.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.trim();
    const cleanRole = role.trim();
    const cleanMessage = message.trim();

    const currentPath =
      typeof window !== 'undefined' ? window.location.pathname.replace(/\/+$/, '') || '/' : '/';
    const source = ['/', '/academy', '/academy/cbam'].includes(currentPath) ? currentPath : '/';

    setSubmitting(true);
    setStatus('');
    try {
      const res = await submitV15Lead({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        organisation: cleanRole,
        profession: cleanRole,
        journey: snapshotJourney(source),
        message: cleanMessage,
        category: 'academy',
        source,
        topic,
        consent: true,
        website,
        request: requestId,
      });

      reportLeadConversion(res, { category: 'academy', topic, source }, conversionConsent);
      setSubmitted({
        refId: res.ref || 'saved',
        topicLabel,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        role: cleanRole,
        message: cleanMessage,
      });

      setLearner('');
      setEmail('');
      setPhone('');
      setRole('');
      setMessage('');
      setConsent(false);
      setConversionConsent(false);
      setRequestId(crypto.randomUUID());
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to save your interest request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    const firstName = submitted.name.split(/\s+/)[0] || submitted.name;

    return (
      <div
        ref={thanksRef}
        className="interest interest-thanks"
        role="status"
        aria-live="polite"
        tabIndex={-1}
      >
        <div className="thanks-icon" aria-hidden="true">
          <svg
            viewBox="0 0 24 24"
            width="28"
            height="28"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>

        <h2>Thank you, {firstName}.</h2>
        <p>
          Your course interest has been encrypted, saved, and queued for notification delivery.
          Submitting this form does not enrol you or charge any fee.
        </p>

        <dl className="thanks-summary">
          <div className="thanks-row">
            <dt>Reference ID</dt>
            <dd className="tabular">#{submitted.refId}</dd>
          </div>
          <div className="thanks-row">
            <dt>Course topic</dt>
            <dd>{submitted.topicLabel}</dd>
          </div>
          <div className="thanks-row">
            <dt>Full name</dt>
            <dd>{submitted.name}</dd>
          </div>
          <div className="thanks-row">
            <dt>Email</dt>
            <dd>{submitted.email}</dd>
          </div>
          <div className="thanks-row">
            <dt>Phone number</dt>
            <dd className="tabular">{submitted.phone}</dd>
          </div>
          <div className="thanks-row">
            <dt>Professional role</dt>
            <dd>{submitted.role}</dd>
          </div>
          {submitted.message && (
            <div className="thanks-row thanks-row-note">
              <dt>Message</dt>
              <dd>{submitted.message}</dd>
            </div>
          )}
        </dl>

        <div className="thanks-actions">
          <button
            type="button"
            className="pill"
            onClick={() => {
              setSubmitted(null);
              resetRequest();
            }}
          >
            Register another interest
          </button>
          <div className="thanks-secondary">
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              WhatsApp +91 7300513512 ↗
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form className="interest" onSubmit={handleSubmit}>
      <h2>Course interest</h2>
      <p>
        Register for email updates when cohorts and enrolment open. Submitting this form does not
        enrol you or take payment.
      </p>
      <input
        type="text"
        name="website"
        hidden
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
      />
      <label>
        Course topic
        <select
          required
          name="topic"
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value as 'cbam' | 'ghg' | 'brsr' | 'esg');
            resetRequest();
          }}
        >
          <option value="cbam">CBAM · In development</option>
          <option value="ghg">GHG accounting · Future interest</option>
          <option value="brsr">BRSR · Future interest</option>
          <option value="esg">ESG · Future interest</option>
        </select>
      </label>
      <label>
        Full name *
        <input
          type="text"
          name="learner"
          autoComplete="name"
          maxLength={90}
          required
          value={learner}
          onChange={(e) => {
            setLearner(e.target.value);
            setStatus('');
          }}
        />
      </label>
      <label>
        Email *
        <input
          type="email"
          name="email"
          autoComplete="email"
          maxLength={180}
          required
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setStatus('');
          }}
        />
      </label>
      <label>
        Phone number *
        <input
          type="tel"
          name="phone"
          autoComplete="tel"
          placeholder="+91 98765 43210"
          maxLength={24}
          required
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value);
            setStatus('');
          }}
        />
      </label>
      <label>
        Professional role *
        <input
          type="text"
          name="role"
          autoComplete="organization-title"
          placeholder="e.g. Sustainability Manager, Export Lead"
          maxLength={100}
          required
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setStatus('');
          }}
        />
      </label>
      <label>
        Message (optional)
        <textarea
          name="message"
          rows={3}
          maxLength={800}
          placeholder="Write any question, learning goal, or note..."
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            setStatus('');
          }}
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          name="consent"
          required
          checked={consent}
          onChange={(e) => {
            setConsent(e.target.checked);
            setStatus('');
          }}
        />
        <span>I agree to receive email updates about the selected course.</span>
      </label>
      <label className="check">
        <input
          type="checkbox"
          name="conversionAnalytics"
          checked={conversionConsent}
          disabled={submitting}
          onChange={(e) => setConversionConsent(e.target.checked)}
        />
        <span>Optional: if Analytics cookies are allowed, count this successfully saved enquiry in Google Analytics. No contact details or reference ID are sent.</span>
      </label>
      <button type="submit" className="pill" disabled={submitting}>
        {submitting ? 'Saving…' : 'Register interest ↗'}
      </button>
      {status && (
        <output role="alert">
          {status}
        </output>
      )}
    </form>
  );
};
