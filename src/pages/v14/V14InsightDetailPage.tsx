import React from 'react';
import { V14Insight } from '../../data/v14Content';
import { V14Footer, V14NavBar } from '../../components/v14/V14Layout';
import { V14StudySection } from '../../components/v14/V14StudySection';

interface V14InsightDetailPageProps {
  insight: V14Insight;
  onNavigate: (path: string) => void;
}

export const V14InsightDetailPage: React.FC<V14InsightDetailPageProps> = ({
  insight,
  onNavigate,
}) => {
  const navLink = (path: string, label: string) => (
    <a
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
        <V14NavBar currentPath={`/insights/${insight.slug}`} onNavigate={onNavigate} />
      </div>

      <main className="inside">
        <div className="essay">
          {navLink('/insights', '← Insights')}
          <small>{insight.categoryLabel}</small>
          <h1>{insight.title}</h1>
          <p>
            <em>{insight.excerpt}</em>
          </p>

          {insight.essaySections.map((sec) => (
            <React.Fragment key={sec.heading}>
              <h2>{sec.heading}</h2>
              <p>{sec.text}</p>
            </React.Fragment>
          ))}

          <a className="cite" href={insight.essaySourceUrl} target="_blank" rel="noreferrer">
            {insight.essaySourceLabel}
          </a>
          <hr />
          <small>READ NEXT</small>
          {navLink(insight.readNextPath, insight.readNextLabel)}
        </div>

        <V14StudySection
          kicker="FIELD EXERCISE · 23 DEC 2026"
          blocks={insight.exerciseBlocks}
          checklist={insight.checklist}
          sourcesNote="Checked 23 December 2026. Examples and practice figures are fictional. For a live decision, confirm which current rules and methods apply to your circumstances."
          sources={insight.sources}
          footerLinks={[
            { label: insight.continueLabel, path: insight.continuePath },
            { label: 'Explore learning options ↗', path: '/academy' },
          ]}
          onNavigate={onNavigate}
        />
      </main>

      <V14Footer onNavigate={onNavigate} />
    </div>
  );
};
