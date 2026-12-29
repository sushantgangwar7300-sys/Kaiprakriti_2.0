import React, { useEffect, useRef, useState } from 'react';
import { V14_CONTACT_TOPICS } from '../../data/v14Content';
import { submitV15Lead } from '../../services/v15Api';
import { snapshotJourney } from '../../services/leadJourney';
import { reportLeadConversion } from '../../services/leadConversion';
import { GMAIL_COMPOSE_URL, V14Footer, V14NavBar, WHATSAPP_URL } from '../../components/v14/V14Layout';

interface V14ContactPageProps {
  queryString: string;
  onNavigate: (path: string) => void;
}

interface SubmittedEnquiry {
  refId: string;
  kind: string;
  name: string;
  email: string;
  organisation: string;
}

export const V14ContactPage: React.FC<V14ContactPageProps> = ({
  queryString,
  onNavigate,
}) => {
  const [kind, setKind] = useState<'general' | 'advisory' | 'academy'>('general');
  const [person, setPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [profession, setProfession] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [conversionConsent, setConversionConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState('');
  const [submitted, setSubmitted] = useState<SubmittedEnquiry | null>(null);
  const thanksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (submitted) {
      thanksRef.current?.focus();
    }
  }, [submitted]);

  useEffect(() => {
    const params = new URLSearchParams(queryString);
    const qType = params.get('type');
    const qService = params.get('service');

    let nextKind: 'general' | 'advisory' | 'academy' = 'general';
    if (qType === 'advisory' || qType === 'academy') {
      nextKind = qType;
    }
    setKind(nextKind);

    if (nextKind === 'advisory' && qService !== null && /^\d$/.test(qService)) {
      const idx = Number(qService);
      if (V14_CONTACT_TOPICS[idx]) {
        setMessage(`I’m interested in ${V14_CONTACT_TOPICS[idx]}.`);
      }
    }
  }, [queryString]);

  const resetRequest = () => {
    setRequestId(crypto.randomUUID());
    setStatus('');
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    if (!person.trim()) {
      setStatus('Please enter your full name.');
      return;
    }
    if (!email.trim()) {
      setStatus('Please enter a valid business email.');
      return;
    }
    if (!message.trim()) {
      setStatus('Please enter details about your enquiry.');
      return;
    }
    if (!consent) {
      setStatus('Please agree to be contacted by email about this enquiry.');
      return;
    }

    setSubmitting(true);
    setStatus('');
    try {
      const cleanName = person.trim();
      const cleanEmail = email.trim();
      const cleanOrg = organisation.trim();
      const res = await submitV15Lead({
        name: cleanName,
        email: cleanEmail,
        organisation: cleanOrg,
        phone: phone.trim(),
        profession: profession.trim(),
        journey: snapshotJourney('/contact'),
        message: message.trim(),
        category: kind,
        source: '/contact',
        topic: 'general',
        consent: true,
        website,
        request: requestId,
      });

      reportLeadConversion(res, { category: kind, topic: 'general', source: '/contact' }, conversionConsent);
      setSubmitted({
        refId: res.ref || 'saved',
        kind,
        name: cleanName,
        email: cleanEmail,
        organisation: cleanOrg,
      });
      setPerson('');
      setEmail('');
      setPhone('');
      setProfession('');
      setOrganisation('');
      setMessage('');
      setConsent(false);
      setConversionConsent(false);
      setRequestId(crypto.randomUUID());
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to save your enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="kp-v14">
      <div className="mast">
        <V14NavBar currentPath="/contact" onNavigate={onNavigate} />
      </div>

      <main className="inside">
        <small>CONTACT</small>
        <div className="split faq">
          <div>
            <h1>
              Contact <em>us.</em>
            </h1>
            <h3>
              <a href={GMAIL_COMPOSE_URL} target="_blank" rel="noopener noreferrer">
                operations@kaiprakriti.com
              </a>
            </h3>
            <div className="contact-channels">
              <a
                className="channel-link whatsapp"
                href="https://wa.me/918077256498"
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.82 14.08c-.24.68-1.42 1.3-1.95 1.38-.5.07-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.19-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.15.12.32.02.51-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.75 1.24 1.61 2 1.1.98 2.03 1.29 2.32 1.43.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38Z" />
                </svg>
                <span>WhatsApp +91 8077256498 ↗</span>
              </a>
              <a
                className="channel-link linkedin"
                href="https://www.linkedin.com/company/kaiprakriti-esg-advisory/"
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                  <path d="M19 3A2 2 0 0 1 21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
                </svg>
                <span>LinkedIn · Kai Prakriti ↗</span>
              </a>
            </div>
            <p style={{ marginTop: 18 }}>India · For direct enquiries</p>
          </div>

          {submitted ? (
            <div
              ref={thanksRef}
              className="glass interest-thanks"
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
              <h2>Thank you, {submitted.name.split(/\s+/)[0] || submitted.name}.</h2>
              <p>
                Your enquiry has been encrypted, saved, and queued for notification delivery.
              </p>
              <dl className="thanks-summary">
                <div className="thanks-row">
                  <dt>Reference ID</dt>
                  <dd className="tabular">#{submitted.refId}</dd>
                </div>
                <div className="thanks-row">
                  <dt>Enquiry type</dt>
                  <dd>{submitted.kind}</dd>
                </div>
                <div className="thanks-row">
                  <dt>Full name</dt>
                  <dd>{submitted.name}</dd>
                </div>
                <div className="thanks-row">
                  <dt>Email</dt>
                  <dd>{submitted.email}</dd>
                </div>
                {submitted.organisation && (
                  <div className="thanks-row">
                    <dt>Organisation</dt>
                    <dd>{submitted.organisation}</dd>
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
                  Submit another enquiry
                </button>
                <div className="thanks-secondary">
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                    WhatsApp +91 8077256498 ↗
                  </a>
                </div>
              </div>
            </div>
          ) : (
          <form className="glass" onSubmit={handleSubmit}>
            <h2>Contact form</h2>
            <strong>Direct enquiry submission connected to Kai Prakriti.</strong>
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
              Enquiry type
              <select
                name="kind"
                value={kind}
                onChange={(e) => {
                  setKind(e.target.value as 'general' | 'advisory' | 'academy');
                  setStatus('');
                }}
              >
                <option value="general">General</option>
                <option value="advisory">Advisory</option>
                <option value="academy">Course / Academy interest</option>
              </select>
            </label>
            <label>
              Full name
              <input
                name="person"
                type="text"
                required
                maxLength={90}
                autoComplete="name"
                value={person}
                onChange={(e) => {
                  setPerson(e.target.value);
                  setStatus('');
                }}
              />
            </label>
            <label>
              Business email
              <input
                name="email"
                type="email"
                required
                maxLength={180}
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setStatus('');
                }}
              />
            </label>
            <label>
              Phone number (optional)
              <input
                name="phone"
                type="tel"
                maxLength={40}
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            <label>
              Profession or job role (optional)
              <input
                name="profession"
                type="text"
                maxLength={125}
                autoComplete="organization-title"
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
              />
            </label>
            <label>
              Organisation (optional)
              <input
                name="organisation"
                type="text"
                maxLength={125}
                autoComplete="organization"
                value={organisation}
                onChange={(e) => setOrganisation(e.target.value)}
              />
            </label>
            <label>
              Issue or enquiry details
              <textarea
                required
                name="message"
                maxLength={800}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  setStatus('');
                }}
              />
            </label>
            <p className="kp-form-privacy">We use these details to respond to your enquiry. <a href="/privacy">Read our privacy information</a>.</p>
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
              <span>I agree to be contacted by email about this enquiry.</span>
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
              {submitting ? 'Saving…' : 'Send enquiry ↗'}
            </button>
            {status && (
              <output role="alert">
                {status}
              </output>
            )}
          </form>
          )}
        </div>

        <section className="paper no-img">
          <div>
            <small>BEFORE YOU WRITE</small>
            <h2>What to include in your enquiry</h2>
            <p>
              Use the form above, email or WhatsApp to reach us directly. Please keep confidential
              files out of your first message.
            </p>
            <ol>
              <li>Advisory — describe the request, reporting period and deadline.</li>
              <li>Academy — mention your role and the skill you want to build.</li>
              <li>Team training — include the audience and an example of a task they need to perform.</li>
            </ol>
            <p>
              Please leave out personal employee records, customer files and confidential production
              data.
            </p>
            <a
              href="/faqs"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/faqs');
              }}
            >
              Read common questions ↗
            </a>
          </div>
        </section>
      </main>

      <V14Footer onNavigate={onNavigate} />
    </div>
  );
};
