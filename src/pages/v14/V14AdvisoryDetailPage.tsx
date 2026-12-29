import { mediaSrcSet } from '../../data/v14Media';
import React from 'react';
import { V14AdvisoryService } from '../../data/v14Content';
import { V14Footer, V14NavBar } from '../../components/v14/V14Layout';
import { V14StudySection } from '../../components/v14/V14StudySection';

interface V14AdvisoryDetailPageProps {
  service: V14AdvisoryService;
  onNavigate: (path: string) => void;
}

export const V14AdvisoryDetailPage: React.FC<V14AdvisoryDetailPageProps> = ({
  service,
  onNavigate,
}) => {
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
        <V14NavBar currentPath={`/advisory/${service.slug}`} onNavigate={onNavigate} />
      </div>

      <main className="inside">
        <div className="essay">
          {service.showKicker && <small>ADVISORY SERVICES</small>}
          {navLink('/advisory', service.backLabel || '← All advisory services')}
          <h1>
            {service.heroTitle}
            {service.heroEmphasis ? (
              <>
                {' '}
                <em>{service.heroEmphasis}</em>
              </>
            ) : null}
          </h1>
          {service.lead && <p>{service.lead}</p>}

          {service.sections.map((sec) => (
            <React.Fragment key={sec.heading}>
              <h2>{sec.heading}</h2>
              <p>{sec.text}</p>
            </React.Fragment>
          ))}

          <details>
            <summary>{service.faq.summary}</summary>
            <p style={{ marginTop: 14 }}>{service.faq.text}</p>
          </details>

          <a className="cite" href={service.citationUrl} target="_blank" rel="noreferrer">
            {service.citationLabel}
          </a>
          <p style={{ marginTop: 20 }}>
            Kai Prakriti coordinates this engagement. A partner consultant matched to your needs
            delivers the specialist work on our behalf.
          </p>
          <hr />
          {navLink(
            `/contact?type=advisory&service=${service.index}`,
            service.ctaLabel,
            'pill'
          )}

          {service.relatedGuideLabel && service.relatedGuidePath && (
            <>
              <small>FIELD GUIDE</small>
              {navLink(service.relatedGuidePath, service.relatedGuideLabel)}
            </>
          )}
        </div>

        <section className="paper" style={{ marginTop: 0 }}>
          <div>
            <small>{service.paper.kicker}</small>
            <h2>{service.paper.title}</h2>
            <p>{service.paper.intro}</p>
            <ol>
              {service.paper.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <h3>{service.paper.outputHeading}</h3>
            <p>{service.paper.outputText}</p>
          </div>
          <img
            width={600}
            height={480}
            loading="lazy"
            src={service.paper.image} srcSet={mediaSrcSet(service.paper.image)} sizes="(max-width: 768px) 100vw, 600px"
            alt={service.paper.imageAlt}
          />
        </section>

        {service.study && (
          <V14StudySection
            kicker={service.study.kicker}
            blocks={service.study.blocks}
            checklist={service.study.checklist}
            sourcesNote={service.study.sourcesNote}
            sources={service.study.sources}
            footerLinks={[
              {
                label: 'Discuss an advisory engagement ↗',
                path: `/contact?type=advisory&service=${service.index}`,
              },
              { label: 'Explore learning options ↗', path: '/academy' },
            ]}
            onNavigate={onNavigate}
          />
        )}

        <div className="tail">
          {navLink('/academy', 'Build team skills ↗')}
          {navLink('/insights', 'Browse field guides ↗')}
          {navLink('/faqs', 'Reporting FAQs ↗')}
        </div>
      </main>

      <V14Footer onNavigate={onNavigate} />
    </div>
  );
};
