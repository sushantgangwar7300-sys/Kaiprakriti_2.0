import React, { useEffect, useState } from 'react';
import { V14_ADVISORY_SERVICES, V14_CONTACT_TOPICS } from '../../data/v14Content';
import { saveLead } from '../../data/leadStore';
import { GMAIL_COMPOSE_URL, V14Footer, V14NavBar } from '../../components/v14/V14Layout';

interface V14ContactPageProps {
  queryString: string;
  onNavigate: (path: string) => void;
}

export const V14ContactPage: React.FC<V14ContactPageProps> = ({
  queryString,
  onNavigate,
}) => {
  const [kind, setKind] = useState<'general' | 'advisory' | 'academy'>('general');
  const [person, setPerson] = useState('');
  const [email, setEmail] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState('');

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

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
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

    const params = new URLSearchParams(queryString);
    const qService = params.get('service');
    const serviceIdx = qService !== null && /^\d$/.test(qService) ? Number(qService) : -1;
    const matchedService =
      kind === 'advisory' && serviceIdx >= 0 && V14_ADVISORY_SERVICES[serviceIdx]
        ? V14_ADVISORY_SERVICES[serviceIdx].slug
        : kind;

    const lead = saveLead({
      name: person.trim(),
      company: organisation.trim() || 'Not specified',
      email: email.trim(),
      phone: '+91 Not Provided',
      companyType: kind,
      serviceId: matchedService,
      status: 'new',
      message: message.trim(),
      notes: ['Submitted via V14 contact form with email contact consent'],
      source: 'Contact Page Enquiry Form',
    });

    setStatus(
      `Enquiry received (Ref: #${lead.id.slice(-6)}). We have saved your request and notified KaiPrakriti@gmail.com.`
    );
    setPerson('');
    setEmail('');
    setOrganisation('');
    setMessage('');
    setConsent(false);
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
                KaiPrakriti@gmail.com
              </a>
            </h3>
            <div className="contact-channels">
              <a
                className="channel-link whatsapp"
                href="https://wa.me/917300513512"
                target="_blank"
                rel="noopener noreferrer"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm5.82 14.08c-.24.68-1.42 1.3-1.95 1.38-.5.07-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.19-1.18-1.57-1.18-3 0-1.42.75-2.12 1.01-2.41.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.15.12.32.02.51-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.75 1.24 1.61 2 1.1.98 2.03 1.29 2.32 1.43.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.27.1 1.69.8 1.98.94.29.15.48.22.55.34.07.12.07.7-.17 1.38Z" />
                </svg>
                <span>WhatsApp +91 7300513512 ↗</span>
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

          <form className="glass" onSubmit={handleSubmit}>
            <h2>Contact form</h2>
            <strong>Direct enquiry submission connected to Kai Prakriti.</strong>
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
            <button type="submit" className="pill">
              Send enquiry ↗
            </button>
            <output role="status">{status}</output>
          </form>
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
