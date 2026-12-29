import React from 'react';
import { V14_MEDIA, mediaSrcSet } from '../../data/v14Media';
import { V14_ADVISORY_SERVICES, V14_ENGAGEMENT_STEPS } from '../../data/v14Content';
import { V14Footer, V14NavBar } from '../../components/v14/V14Layout';
import { V14ThreadArt } from '../../components/v14/V14ThreadArt';

interface V14AdvisoryPageProps {
  onNavigate: (path: string) => void;
}

export const V14AdvisoryPage: React.FC<V14AdvisoryPageProps> = ({ onNavigate }) => {
  const navLink = (path: string, label: string, ariaLabel?: string) => (
    <a
      href={path}
      aria-label={ariaLabel}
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
        <V14NavBar currentPath="/advisory" onNavigate={onNavigate} />
      </div>

      <main className="inside">
        <section className="advisory-hero-wrap">
          <div className="advisory-hero-art" aria-hidden="true">
            <V14ThreadArt />
          </div>
          <div className="advisory-hero-scrim" aria-hidden="true" />
          <div className="advisory-hero-copy">
            <small>ADVISORY</small>
            <h1>
              From records
              <br />
              to <em>reports.</em>
            </h1>
            <p>
              ESG and sustainability advisory for Indian teams: EU CBAM buyer-data readiness, BRSR evidence and Scope 1–3 carbon accounting. Bring a reporting request or gap in your data.
            </p>
          </div>
        </section>

        <section className="how" style={{ paddingInline: 0 }}>
          <div>
            <small>OUR ENGAGEMENT MODEL</small>
            <h2>How we work</h2>
            <p>
              Kai Prakriti coordinates your ESG engagement. Partner consultants and advisers deliver
              the specialist work on our behalf, matched to your sector and reporting needs.
            </p>
            {navLink('/contact?type=advisory', 'Discuss your brief ↗')}
          </div>
          <ol className="how-list">
            {V14_ENGAGEMENT_STEPS.map((step) => (
              <li key={step.title} className="how-step" tabIndex={0}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <div className="ledger paperList">
          {V14_ADVISORY_SERVICES.map((service) => (
            <div className="row" key={service.slug}>
              <small>{service.num}</small>
              <h2>{service.title}</h2>
              <div>
                {service.summary}
                <a
                  className="cite"
                  href={service.ledgerCitationUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {service.ledgerCitationLabel}
                </a>
              </div>
              {navLink(
                `/advisory/${service.slug}`,
                'Details ↗',
                `Explore ${service.title}`
              )}
            </div>
          ))}
        </div>

        <p>
          Our work covers consulting, preparation and training. We do not provide or arrange
          verification.
        </p>

        <section className="paper">
          <div>
            <small>WORKING TOGETHER</small>
            <h2>From the first request to handover</h2>
            <p>
              Start with a specific decision. An export buyer may need a product file, while a
              board may want a year-on-year explanation. The audience determines the scope.
            </p>
            <ol>
              <li>Scope the question. Agree the sites, reporting period, recipients and due date.</li>
              <li>Review one sample. Check the units, source documents and gaps before expanding the work.</li>
              <li>Agree responsibilities. Name the preparer and reviewer for each item.</li>
              <li>Hand over the working file. Walk through the methods, open issues and next update.</li>
            </ol>
            {navLink('/contact?type=advisory', 'Outline your reporting challenge ↗')}
          </div>
          <img
            width={600}
            height={480}
            loading="lazy"
            src={V14_MEDIA.topic1} srcSet={mediaSrcSet(V14_MEDIA.topic1)} sizes="(max-width: 768px) 100vw, 600px"
            alt="Calculator and statements laid out for review"
          />
        </section>
      </main>

      <V14Footer onNavigate={onNavigate} />
    </div>
  );
};
