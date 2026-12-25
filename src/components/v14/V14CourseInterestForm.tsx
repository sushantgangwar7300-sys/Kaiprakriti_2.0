import React, { useState } from 'react';
import { saveLead } from '../../data/leadStore';

export const V14CourseInterestForm: React.FC<{ sourceLabel?: string }> = ({
  sourceLabel = 'Academy Course Interest Form',
}) => {
  const [topic, setTopic] = useState('cbam');
  const [learner, setLearner] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('');
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState('');
  const [submittedRef, setSubmittedRef] = useState('');

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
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

    const topicLabels: Record<string, string> = {
      cbam: 'CBAM · In development',
      ghg: 'GHG accounting · Future interest',
      brsr: 'BRSR · Future interest',
      esg: 'ESG · Future interest',
    };

    const extraMessage = message.trim();
    const formattedMessage = extraMessage
      ? `Course interest registered for: ${topicLabels[topic] || topic}. Role: ${role.trim()}. Message: ${extraMessage}`
      : `Course interest registered for: ${topicLabels[topic] || topic}. Role: ${role.trim()}.`;

    const lead = saveLead({
      name: learner.trim(),
      company: role.trim(),
      email: email.trim(),
      phone: phone.trim(),
      companyType: 'academy',
      serviceId: `academy-${topic}`,
      status: 'new',
      message: formattedMessage,
      notes: ['Course interest update consent confirmed'],
      source: sourceLabel,
    });

    setSubmittedRef(lead.id);
    setStatus(
      `Interest recorded (Ref: #${lead.id.slice(-6)}). We will email updates about ${topicLabels[topic] || topic}. This does not enrol you or charge any fee.`
    );
    setLearner('');
    setEmail('');
    setPhone('');
    setRole('');
    setMessage('');
    setConsent(false);
  };

  return (
    <form className="interest" onSubmit={handleSubmit}>
      <h2>Course interest</h2>
      <p>
        Register for email updates when cohorts and enrolment open. Submitting this form does not enrol you or take payment.
      </p>
      <label>
        Course topic
        <select
          required
          name="topic"
          value={topic}
          onChange={(e) => {
            setTopic(e.target.value);
            setStatus('');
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
      <button type="submit" className="pill">
        Register interest ↗
      </button>
      <output role="status" data-ref={submittedRef || undefined}>
        {status}
      </output>
    </form>
  );
};
