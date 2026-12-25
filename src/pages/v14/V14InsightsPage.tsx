import React, { useState } from 'react';
import { V14_MEDIA } from '../../data/v14Media';
import {
  V14_INSIGHT_FILTERS,
  V14_INSIGHTS,
  V14InsightCategory,
} from '../../data/v14Content';
import { V14Footer, V14NavBar } from '../../components/v14/V14Layout';

interface V14InsightsPageProps {
  onNavigate: (path: string) => void;
}

export const V14InsightsPage: React.FC<V14InsightsPageProps> = ({ onNavigate }) => {
  const [activeTopic, setActiveTopic] = useState<V14InsightCategory>('all');

  const visibleGuides =
    activeTopic === 'all'
      ? V14_INSIGHTS
      : V14_INSIGHTS.filter((guide) => guide.key === activeTopic);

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
        <V14NavBar currentPath="/insights" onNavigate={onNavigate} />
      </div>

      <main className="inside">
        <small>INSIGHTS</small>
        <h1>
          Field notes <em>on ESG.</em>
        </h1>

        <div className="kp-filters" role="group" aria-label="Filter field guides">
          {V14_INSIGHT_FILTERS.map((filter) => (
            <button
              key={filter.id}
              type="button"
              aria-pressed={activeTopic === filter.id}
              onClick={() => setActiveTopic(filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </div>

        <div className="library">
          {visibleGuides.map((guide) => (
            <a
              key={guide.slug}
              href={`/insights/${guide.slug}`}
              style={
                guide.featuredBg
                  ? {
                      background: `linear-gradient(#071014c7, #061313ec), url(${V14_MEDIA.hills}) center/cover`,
                    }
                  : undefined
              }
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/insights/${guide.slug}`);
              }}
            >
              <small>{guide.categoryLabel} ↗</small>
              <h2>{guide.title}</h2>
              <p>{guide.excerpt}</p>
            </a>
          ))}
        </div>

        <div className="tail">
          {navLink('/news', 'View regulatory news ↗')}
          {navLink('/faqs', 'Common reporting questions ↗')}
          {navLink('/academy', 'Explore Academy ↗')}
        </div>
      </main>

      <V14Footer onNavigate={onNavigate} />
    </div>
  );
};
