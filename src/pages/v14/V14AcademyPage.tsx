import React from 'react';
import { V14_MEDIA, mediaSrcSet } from '../../data/v14Media';
import { V14Footer, V14NavBar } from '../../components/v14/V14Layout';
import { V14CourseInterestForm } from '../../components/v14/V14CourseInterestForm';

interface V14AcademyPageProps {
  onNavigate: (path: string) => void;
}

export const V14AcademyPage: React.FC<V14AcademyPageProps> = ({ onNavigate }) => {
  const navLink = (path: string, label: string, className?: string) => (
    <a
      className={className}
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
    <div className="kp-v14">
      <div className="mast">
        <V14NavBar currentPath="/academy" onNavigate={onNavigate} />
      </div>

      <main className="inside">
        <small>ACADEMY</small>
        <h1>
          ESG and CBAM learning <em>at your pace.</em>
        </h1>

        <div className="learn">
          <div>
            <small>KAI PRAKRITI ACADEMY · COMING SOON</small>
            <h2>
              Learn how <em>CBAM works.</em>
            </h2>
            <p>
              Explore the EU Carbon Border Adjustment Mechanism and learn how to use European
              Commission guidance when responding to emissions data requests.
            </p>
            <div className="timing">
              <b>10–12 hours</b> of planned self-paced learning
              <br />
              <b>15–30 days</b> suggested study window
            </div>
            <p>Paid online subscription in development. Launch date and price are unconfirmed.</p>
            {navLink('/academy/cbam', 'Explore the CBAM course ↗', 'pill')}
          </div>
          <V14CourseInterestForm sourceLabel="Academy Page Course Interest" />
        </div>

        <div className="paperList" style={{ marginTop: 0 }}>
          <h2>Planned learning path</h2>
          <p>
            Choose a study rhythm that fits around reporting cycles. For a 12-hour course, 48
            minutes a day over 15 days or 24 minutes a day over 30 days would cover the same
            material. These are examples, not access limits.
          </p>
          <p>
            Enrolment and subscription payments are not open. Additional greenhouse gas accounting
            courses are under consideration.
          </p>
          {navLink('/insights', 'Explore free guides ↗')}
        </div>

        <section className="paper" style={{ marginTop: 0 }}>
          <div>
            <small>FREE PRACTICE</small>
            <h2>Try a reporting exercise</h2>
            <p>
              Imagine your buyer requests production data for a quarter. You have monthly utility
              invoices and an output register that covers two products.
            </p>
            <ol>
              <li>Write down which products and dates the request covers.</li>
              <li>Flag any invoice spanning two reporting periods.</li>
              <li>List the additional information you would need to separate shared inputs.</li>
            </ol>
            <h3>Check your approach</h3>
            <p>
              Can another analyst trace each figure to a source and tell what is still unknown?
              Keep assumptions separate from measured values.
            </p>
            {navLink('/insights/cbam-buyer-request', 'Compare with the CBAM guide ↗')}
          </div>
          <img
            width={600}
            height={480}
            loading="lazy"
            src={V14_MEDIA.topic4} srcSet={mediaSrcSet(V14_MEDIA.topic4)} sizes="(max-width: 768px) 100vw, 600px"
            alt="Learner taking notes beside a laptop"
          />
        </section>
      </main>

      <V14Footer onNavigate={onNavigate} />
    </div>
  );
};
